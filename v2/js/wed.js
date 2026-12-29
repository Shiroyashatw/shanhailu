'use strict';
/* V2-M3 提親、訂親、成親那一天（docs/specs/batch52/b52_M3.md、b52_M_common.md）。字首 hun；道具與物件代號 wed_item.js、畫 art_wed.js。
 * 情緣的狀態只透過 love.js；這裡另存 S.hun（用到才建）：
 *   pj 訂做玉佩 { t 哪時好, who 哪個玉匠 }、no 婉拒後幾號以前不能再提、
 *   d 對象、day 喜事那天、lv 酒席 0–2、map、at [x, y] 行禮台、door [x, y] 他等你的地方、po 白民三根彩帶樁、
 *   st 0 還沒去接｜1 走過去的路上｜2 行禮｜3 喜宴｜4 辦完、n 行了幾禮、to 敬過的人、kd 給過糖的孩子、miss 誤過幾次、ev／sd 說過提醒的那天、
 *   rb 穿喜服的那天、wd 成親那天。
 * 那天的走位登記在 npcActAdd（15，跟節一樣）；日子避開當地的節，所以不會兩邊搶人。 */
const HUN = {
  HEARTS: 8, DAYS: 10, AGAIN: 7, FEE: 80, PICK: [3, 7], LATE: 3, MISS: -100, OFF: -300, JOY: 50, TOAST: 4, RITE: 2,
  // 酒席：名字、錢、客人（大人、孩子）、要敬幾位、地方人緣、客人的好感
  FEAST: [['簡單', 60, 5, 1, 3, 1, 3], ['像樣', 150, 9, 2, 4, 2, 5], ['風光', 400, 14, 4, 5, 3, 8]],
  // 哪時能去接人、哪時收場：狐民夜裡辦
  H: (r) => (r === 'fox' ? [1080, 1430] : [480, 1320]), DECO: 360, LAMP: 1140
};
const HUN_RAW = ['qq2_jade_raw', 'qq2_jade', 'jade', 'qg_jade', 'kl_jade'];
const HUN_JADE = ['np_jia', 'zd_star', 'qq2_jader'];
// 主事人：里正、村長、族裡的長者，沒有就客棧掌櫃；本人就是對象的跳過，換下一位
const HUN_HOST = { fuzhao: ['fz_keeper', 'fz_poler'], zhangze: ['zz_chief', 'zz_ferry'], wild: ['np_zhou', 'np_liu'], guandao: ['np_ge', 'np_jia'], xikou: ['xk_chief', 'xk_herbwoman'], zhendong: ['zd_innkeep', 'zd_star'], zhennan: ['zn_innkeep', 'zn_star'], zhenbei: ['zb_innkeep', 'zb_star'], zhenxi: ['zx_innk', 'zx_star'],
  qingqiu: ['qq2_oldw', 'qq2_winer'], hanyuan: ['hyn_barter', 'hyn_keeper'], xibei: ['xb_old', 'xb_saltold'], heishui: ['hs2_inn', 'hs2_fish'], qigong: ['qg_inn', 'qg_boss'], miaoqun: ['ds_head', 'ds_tea'], yanzhou: ['yzu_elder', 'yzu_inn'] };
const HUN_PLACE = { fuzhao: '腐骨沼', zhangze: '瘴口村', nanhuang: '南荒', wild: '灰窯鎮', guandao: '渡陰關', xikou: '溪口村', zhendong: '鎮東城', zhennan: '鎮南城', zhenbei: '鎮北城', zhenxi: '鎮西城', qingqiu: '青丘', hanyuan: '寒淵', xibei: '枯柳村', heishui: '黑水渡', qigong: '奇肱國', miaoqun: '東山驛', yanzhou: '炎州' };
// 行禮：台子叫什麼、按鈕上的動作、三禮各一句、辦完那句
const HUN_RITE = {
  human: ['喜案', '行禮', ['你們並肩站好，一起朝外面的山彎了彎腰。左邊的紅燭亮了。', '轉過身，朝來的人彎了彎腰。右邊的紅燭也亮了。', '最後一禮，你們面對面，差點碰到頭，兩個人都笑了。']],
  fox: ['燈架', '掛燈', ['你掛上第一盞燈：照來的路。', '對方掛上第二盞：照回家的路。', '第三盞一起掛。燈一亮，林子裡好像也有人在笑。']],
  kuafu: ['火塘', '分餅', ['大餅架在火邊，你們一人抓一頭，掰開了。', '你把大的那塊遞過去，對方又推回來。', '一人一塊，吃得乾乾淨淨。火塘跟著竄高了一截。']],
  baimin: ['彩樁', '繫彩帶', ['第一根樁繫上了。白獸低頭聞了聞，打了個噴嚏。', '第二根樁繫上了。路邊的人把草料塞給牠吃。', '第三根樁繫上，剛好繞完一圈。白獸把頭靠在你們中間。']],
  yanhuo: ['銅爐', '點火', ['你把火種放進爐裡，小小一點紅。', '對方在旁邊添了一把，兩團火併成一團。', '你們一起蓋上爐蓋，火聲轟地一響，整條路都暖了。']],
  yumin: ['羽架', '贈羽', ['你把一根白羽遞過去，對方插在架上。', '對方回贈一根帶紅尖的，也插上了。', '兩根羽毛繫在一起。風剛好來了，帶走了幾片絨。']],
  qigong: ['放飛台', '放機關鳥', ['你扶著鳥身，對方上弦，喀、喀、喀。', '翅膀張開了。你們各檢查一邊，都說對方那邊歪了。', '一起鬆手，機關鳥歪歪地飛起來，越飛越穩。']],
  maomin: ['老樹', '繫藤', ['第一圈藤繞上老樹，你拉這頭，對方拉那頭。', '第二圈繞上去，夾了一朵小白花。', '第三圈打了個結。長輩說，樹活多久，結就在多久。']]
};
// 賀詞照性情；族的那一句給辦喜事那一族的客人
const HUN_JOY = { alert: ['路上我看過了，沒事，安心吃。', '你們倆，以後出門要報一聲。'], muddle: ['恭喜恭喜！咦，我是坐這桌嗎？', '喝喜酒……對，是今天。恭喜！'], timid: ['恭、恭喜你們。', '我不太會說話……祝你們好。'], hot: ['乾了！祝你們天天熱鬧！', '早就看你們對眼了！恭喜！'],
  frank: ['好好過日子，別的都是小事。', '這杯我敬你們，實在人配實在人。'], stingy: ['禮我包了，別當面拆啊。', '酒不錯。你們要省著過，日子長。'], mild: ['看你們站在一起，真好看。', '以後有好吃的，記得分一半給對方。'], quiet: ['……恭喜。', '嗯，很好。'] };
const HUN_JOY_R = { fox: '燈還亮著，今晚誰都別先走。', kuafu: '餅分得勻，日子就勻。', baimin: '白獸肯跟著走，是好兆頭。', yanhuo: '爐子旺，家就旺。', yumin: '順風，一路都順風。', qigong: '那隻鳥飛得比我做的穩。', maomin: '藤繫得緊，好。' };
const HUN_KID = ['糖！是紅紙的！', '新衣服好漂亮！', '我可以再拿一顆嗎？', '燈會自己晃耶！'];

/* ---------- 讀 ---------- */
const hunS = () => S.hun || (S.hun = {});
const hunRace = (def) => raceOf({ look: DEF[def].look, race: DEF[def].race });
const hunRi = (def) => XI_IDS.indexOf(hunRace(def));
// 早年三張圖的人沒寫 map
const hunHome = (def) => DEF[def].map || { fz: 'fuzhao', zz: 'zhangze' }[def.slice(0, 2)] || (def === 'np_bone' ? 'nanhuang' : 'wild');
const hunMin = () => SHL_TIME.minOfDay(S.t);
const hunT0 = () => (S.hun.day - 1) * 1440;
const hunDate = (d) => { const t = (d - 1) * 1440; return `${SHL_DATA.SEASONS[SHL_TIME.seasonOf(t)]} ${SHL_TIME.dayOfSeason(t)} 日`; };
// 訂了日子、對象還是那一位
const hunOn = () => (S && S.hun && S.hun.day && lyCur() === S.hun.d ? S.hun : null);
// 就是今天、人在那張圖
const hunHere = () => { const H = hunOn(); return H && H.day === day() && H.map === mapId() && outdoors() ? H : null; };
const hunSpouse = () => S.ents.find(e => e.def === S.hun.d && !e.dead);
const hunWet = () => /rain|downpour|storm|typhoon|snow|blizzard/.test(wxNow());
const hunHost = (def) => { const m = hunHome(def), L = (HUN_HOST[m] || []).concat(Object.keys(DEF).filter(id => DEF[id].inn && hunHome(id) === m)); return L.find(id => id !== def && DEF[id] && childOk(id)); };
const hunWant = (r) => HUN_RITE[r][0];
// 那張圖那天有沒有節（入夜才開的也算）；灰窯與各鎮的老節日照 fest.js
const hunFest = (m, d) => { const t = (d - 1) * 1440, pl = m === 'wild' ? 'huiyao' : FEST_PLACE[m];
  return FL_IDS.some(id => FLX[id].map === m && [720, 1380].some(x => flDayOf(FLX[id], t + x) >= 0)) || (!!pl && pl !== 'none' && festsOf(t + 720, pl).length > 0); };
const hunFree = (m, d) => { while (hunFest(m, d)) d++; return d; };

/* ---------- 玉佩：玉匠、天星的首飾櫃訂做，隔天取 ---------- */
const hunRaw = () => HUN_RAW.find(id => countItem(id));
function hunPeiOrder(e) {
  const raw = hunRaw(); if (!raw) { this.line = '「料要你自己帶。一塊玉就好，玉珮也行，我剖開重磨。」'; return; }
  if (P.gold < HUN.FEE) { this.line = '「工錢 80 兩，先付。」'; return; }
  takeItems(raw, 1); P.gold -= HUN.FEE; hunS().pj = { t: day() * 1440 + 480, who: e.def };
  this.line = '「剖一塊玉做兩塊，合起來才是一個圓。明天早上來拿。」'; log(`你留下一塊${ITEMS[raw].n}和 ${HUN.FEE} 兩，訂了一對玉佩。明天早上來取。`, 'good'); UI.refresh();
}
function hunPeiTake() { if (!S.hun || !S.hun.pj || S.t < S.hun.pj.t) return; delete S.hun.pj; addItem('hun_pei', 1); this.line = '「你看這條縫，對得上吧？天底下只有這兩塊對得上。」'; log('你拿到了一對玉佩。', 'good'); UI.refresh(); }

/* ---------- 提親 ---------- */
// 差什麼（空字串＝可以開口）
function hunLack(def) {
  const s = S.hun || {}, dd = HUN.DAYS - (day() - S.ly.since);
  if (s.no > day()) return `再等 ${s.no - day()} 天`; if (lyHearts(def) < HUN.HEARTS) return `要 ${HUN.HEARTS} 顆心`; if (dd > 0) return `再交往 ${dd} 天`;
  if (!S.home || !Object.keys(S.home.s || {}).length) return '你還沒有自己的家'; if (!countItem('hun_pei')) return '要一對玉佩（玉匠、天星掌櫃訂做）'; return '';
}
function hunAsk(e) {
  const def = e.def, W = LY_WHO[def].wed || {}; if (lyStage(def) !== 1 || hunLack(def)) return;
  if (P.wanted || ['bad', 'xiong'].includes(kTier(P.karma))) { hunS().no = day() + HUN.AGAIN; this.line = chQuote(W.no || '你外頭的事還沒了。先把自己站穩，再來問我。'); log(`${DEF[def].n}沒有答應。過 ${HUN.AGAIN} 天再問。`, 'sys'); return; }
  if (!lySet(def, 2, 'wed')) return;
  takeItems('hun_pei', 1); addItem('hun_yu', 1); if (S.hun) delete S.hun.no; UI.emote(e, '♥'); this.line = chQuote(W.yes || '好。這一塊我收著，那一塊你收著。');
  log(`${DEF[def].n}答應了，一人一塊玉佩。去找${HUN_PLACE[hunHome(def)] || '當地'}的${DEF[hunHost(def)].n}訂日子吧。`, 'good'); UI.refresh();
}
// 退親、婚約取消：酒席錢不退
function hunClear() { const s = S.hun; if (!s) return; for (const k of ['d', 'day', 'lv', 'map', 'at', 'door', 'po', 'st', 'n', 'to', 'kd', 'miss', 'ev', 'sd']) delete s[k]; }
function hunOff(def, why) { hunClear(); if (lyStage(def) === 2 && lySet(def, 0, why)) lyAdd(def, HUN.OFF, why); UI.refresh(); }
function hunInfo(e) {
  const def = e.def, H = hunOn(), at = [e.x, e.y], hn = DEF[hunHost(def)].n, pl = HUN_PLACE[hunHome(def)] || '';
  headOpen({ kind: 'obj', at, title: '你們的喜事', text: H ? `${hunDate(H.day)}（${H.day === day() ? '今天' : `還有 ${H.day - day()} 天`}），在${pl}辦。酒席：${HUN.FEAST[H.lv][0]}。` : `還沒訂日子。去找${pl}的${hn}。`,
    opts: [{ label: '好', fn: () => {} }, { label: '退親', cls: 'danger', fn: () => headOpen({ kind: 'obj', at, title: '真的要退親？', text: `${H ? '酒席錢不退。' : ''}退了以後，要過 ${LY.COOL} 天才能再跟人交往。`,
      opts: [{ label: '再想想', fn: () => {} }, { label: '退親', cls: 'danger', fn: () => { hunOff(def, 'wed_off'); log(`你把話說開了。${DEF[def].n}點點頭，把玉佩收進抽屜裡。`, 'bad'); } }] }) }] });
}

/* ---------- 訂日子 ---------- */
// 那一塊地：台子兩格、前面的毯子一定要空，其餘越空越好、離他家越近越好
const hunOpen = (x, y) => { const k = K(x, y); return inb(x, y) && x > 1 && y > 1 && x < MW - 2 && y < MH - 2 && (!OB[k] || OB[k] === O.BUSH || OB[k] === O.FLOWER) && BIN[k] < 0 && !NODE_AT[k] && GR[k] !== G.FIELD && passable(x, y); };
const hunNoDoor = (x, y) => !DIRS.some(([a, b]) => OB[K(x + a, y + b)] === O.DOOR || OB[K(x + a, y + b)] === O.HM_SHUT);
// 有些村子的屋子沒登記成建築（BIN 都是 −1）：左右都有牆、上或下也有牆，六格以內，就當屋裡。lane：兩邊夾牆的窄巷也算
const hunIn = (x, y, lane) => { const hit = ([a, b]) => { for (let i = 1; i < 7; i++) { const X = x + a * i, Y = y + b * i; if (!inb(X, Y)) return false; const d = ODEF[OB[K(X, Y)]]; if (d && d.b && d.s) return true; } return false; }, [u, r, d, l] = DIRS.map(hit); return r && l && (lane || u || d); };
// 等你的地方：他家門外；屋子沒登記的從他站的地方走出去，第一格屋外
function hunDoor(D) {
  const w = woDoor(D); if (w && !hunIn(w.x, w.y)) return [w.x, w.y]; const q = [nsaNearFree(D.pos[0], D.pos[1])], seen = new Set([K(...q[0])]);
  for (let i = 0; i < q.length && i < 400; i++) { const [x, y] = q[i]; if (BIN[K(x, y)] < 0 && !hunIn(x, y) && hunOpen(x, y) && hunNoDoor(x, y)) return q[i]; for (const [a, b] of DIRS) { const k = K(x + a, y + b); if (!seen.has(k) && (passable(x + a, y + b) || OB[k] === O.DOOR)) { seen.add(k); q.push([x + a, y + b]); } } }
  return w ? [w.x, w.y] : q[0];
}
function hunSite(def) {
  const D = DEF[def], dr = hunDoor(D); let best = null; const foe = S.ents.filter(e => e.k === 'mon' && !e.dead);
  for (let r = 3; r < 27 && !(best && best.s < r); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const cx = dr[0] + dx, cy = dr[1] + dy; if (!hunOpen(cx, cy) || !hunOpen(cx + 1, cy)) continue;
    let bad = 0; for (let y = 0; y < 4 && bad < 99; y++) for (let x = 0; x < 2; x++) if (!hunOpen(cx + x, cy + y)) bad = 99; if (bad || hunIn(cx, cy + 1) || hunIn(cx, cy + 3)) continue;
    for (let y = -1; y < 7; y++) for (let x = -5; x < 7; x++) if (!hunOpen(cx + x, cy + y)) bad++; if (bad > 40) continue;
    const s = r * .6 + bad * .9 + foe.filter(e => Math.abs((e.hx || e.x) - cx) + Math.abs((e.hy || e.y) - cy) < 16).length * 4; if (best && s >= best.s) continue;
    const p = findPath(null, dr[0], dr[1], cx, cy + 1, 20000); if (p) best = { s, at: [cx, cy] };
  }
  if (!best) best = { at: nsaNearFree(dr[0], dr[1] + 3) };
  const [cx, cy] = best.at, po = hunRace(def) !== 'baimin' ? null : [[-9, 1], [1, 9], [10, 1]].map(([x, y]) => {
    for (let r = 0; r < 9; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = cx + x + i, Y = cy + y + j; if (Math.max(Math.abs(i), Math.abs(j)) === r && hunOpen(X, Y) && hunOpen(X, Y + 1) && !ROAD[K(X, Y)] && hunNoDoor(X, Y) && !hunIn(X, Y, 1) && !hunIn(X, Y + 1, 1) && (X < cx - 7 || X > cx + 8 || Y > cy + 7) && findPath(null, cx, cy + 1, X, Y + 1, 20000)) return [X, Y]; } return [cx + x, cy + y]; });
  return { at: best.at, door: dr, po };
}
function hunBook(e) {
  const def = lyCur(); if (!def || lyStage(def) !== 2 || hunOn()) return; const m = hunHome(def), at = [e.x, e.y], days = []; let site = null;
  for (let d = day() + HUN.PICK[0]; d <= day() + HUN.PICK[1]; d++) if (!hunFest(m, d)) days.push(d);
  if (!days.length) days.push(hunFree(m, day() + HUN.PICK[1] + 1));
  headOpen({ kind: 'obj', at, title: `${DEF[e.def].n}翻了翻日子`, text: `跟${DEF[def].n}的喜事，哪一天辦？${hunRace(def) === 'fox' ? '（狐民入夜才迎親）' : ''}`,
    opts: days.map(d => ({ label: `${hunDate(d)}（${d - day()} 天後）`, fn: () => { const W = Object.assign({ d: def, day: d, map: m, n: 0 }, site || (site = hunSite(def))), N = HUN.FEAST.map((_, lv) => hunGuests(Object.assign({}, W, { lv })).n); headOpen({ kind: 'obj', at, title: '酒席怎麼擺？', text: `${hunDate(d)}。這是辦酒席的錢，先付。`,
      opts: HUN.FEAST.map(([n, c], lv) => { const few = lv > 0 && N[lv] <= Math.max(...N.slice(0, lv)); return { label: `${n}・${c} 兩・${few ? '這裡湊不到這麼多人' : N[lv] + ' 位客人' + (P.gold < c ? '（銀兩不夠）' : '')}`, dis: few || P.gold < c, fn: () => {
        if (hunOn() || lyStage(def) !== 2 || P.gold < c) return; P.gold -= c; Object.assign(hunS(), { d: def, day: d, lv, map: m, st: 0, n: 0, to: [], kd: [], miss: 0 }, site); HUN_G = { key: '' }; HUN_R = { key: '' };
        log(`日子訂在${hunDate(d)}，${n}的酒席，${c} 兩。那天${hunRace(def) === 'fox' ? '入夜（18:00）' : '早上八點'}以後，去${DEF[def].n}家門口接人。`, 'good'); save(); UI.refresh();
      } }; }) }); } })) });
}

/* ---------- 那一天：擺設 ---------- */
let HUN_K = '', HUN_G = { key: '' };
const hunLay = { silk: [[-2, 0], [3, 0], [-1, 5], [2, 5], [-5, 1], [6, 1]], lamp: [[-4, 0], [5, 0], [-5, 3], [6, 3], [-4, 6], [5, 6]], table: [[-3, 2], [4, 2], [-3, 4], [4, 4], [-6, 5], [7, 5]] };
// 從毯子走得到、不繞遠的格子：隔著牆的那一邊不擺桌、不坐人。一天算一次
let HUN_R = { key: '' };
function hunReach(H) {
  const key = H.day + H.map + H.at; if (HUN_R.key === key) return HUN_R.m; const m = new Map([[K(H.at[0], H.at[1] + 1), 0]]);
  for (const [k, d] of m) if (d < 13) for (const [a, b] of DIRS) { const x = k % MW + a, y = (k / MW | 0) + b, n = K(x, y); if (!m.has(n) && inb(x, y) && (hunOpen(x, y) || (OB[n] >= O.HUN_SILK && OB[n] <= O.HUN_POST))) m.set(n, d + 1); }
  HUN_R = { key, m }; return m;
}
function hunList(H) {
  const [cx, cy] = H.at, ri = hunRi(H.d), n = [2, 4, 6][H.lv], wet = hunWet(), out = [], R0 = hunReach(H);
  // 換位子擺會擋到毯子，所以站著人的那一格先空著，下一刻再擺
  const put = (x, y, o, v, l, mat) => { const k = K(x, y); if (inb(x, y) && (mat || R0.has(k)) && (OB[k] === o || (hunOpen(x, y) && (mat || (!entAt(x, y) && !(P.x === x && P.y === y) && hunNoDoor(x, y)))))) out.push([x, y, o, v, l]); };
  if (hunCore(H)) out.push([cx, cy, O.HUN_ALTAR, ri * 4 + (H.n | 0), 3.2], [cx + 1, cy, O.HUN_PART, 0]);
  for (let y = 1; y < 5; y++) for (let x = 0; x < 2; x++) put(cx + x, cy + y, O.HUN_MAT, ri, 0, 1);
  hunLay.table.slice(0, n).forEach(([x, y]) => put(cx + x, cy + y, O.HUN_TABLE, ri + (wet ? 8 : 0)));
  // 壞天氣：喜綢、喜燈收一半
  hunLay.silk.slice(0, wet ? n / 2 : n).forEach(([x, y]) => put(cx + x, cy + y, O.HUN_SILK, ri)); hunLay.lamp.slice(0, wet ? n / 2 : n).forEach(([x, y]) => put(cx + x, cy + y, O.HUN_LAMP, ri, 2.6));
  if (H.lv === 2 && !wet) for (const [x, y] of [[-1, 2], [2, 3], [-1, 4], [0, 6], [1, 7]]) put(cx + x, cy + y, O.WO_PETAL, (x + y) & 1, 0, 1);
  const w = woBeside({ x: H.door[0], y: H.door[1] }); if ((H.dk || w) && Math.abs(H.door[0] - cx) + Math.abs(H.door[1] - cy) > 5) put(...(H.dk || (H.dk = w)), O.HUN_DOOR, ri);
  if (H.po) H.po.forEach(([x, y], i) => { if (OB[K(x, y)] === O.HUN_POST || (!entAt(x, y) && !(P.x === x && P.y === y))) put(x, y, O.HUN_POST, i < H.n ? 1 : 0, 0, 1); });
  return out;
}
// 台子那兩格站著人就請他讓開；你站著就等你走開
function hunCore(H) {
  const [cx, cy] = H.at;
  for (const x of [cx, cx + 1]) { const k = K(x, cy); if (OB[k] === O.HUN_ALTAR || OB[k] === O.HUN_PART) continue; if (P.x === x && P.y === cy) return false; const e = entAt(x, cy); if (e) placeNear(e, x, cy + 1); if (entAt(x, cy)) return false; }
  return true;
}
// 寫進地圖：位子一格不偏（nsa_fest.js 的 nsaDeco 遇到人會往旁邊挪，毯子不能挪），收的時候還原成原來的東西
let HUN_D = null;
function hunDeco(list) {
  const m = mapId();
  if (HUN_D && HUN_D.map === m) for (const [k, o, p, pv] of HUN_D.ks) if (OB[k] === o) { OB[k] = p; if (pv === undefined) delete OVAR[k]; else OVAR[k] = pv; }
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].hun) LIGHTS.splice(i, 1);
  if (!list) { HUN_D = null; return; }
  HUN_D = { map: m, ks: list.map(([x, y, o, v, l]) => { const k = K(x, y), q = [k, o, OB[k] === o ? 0 : OB[k], OVAR[k]]; OB[k] = o; OVAR[k] = v | 0; if (l) LIGHTS.push({ x, y, r: l, o, hun: 1 }); return q; }) };
}
function hunSync() {
  const H = hunHere(); if (!H || hunMin() < HUN.DECO) { if (HUN_D) hunDeco(null); HUN_K = ''; return; }
  const key = [S.t, H.st, H.n, mapId()].join(); if (key === HUN_K && HUN_D) return; HUN_K = key; hunDeco(hunList(H));
}
{ const F0 = festSync; festSync = function () { F0.apply(this, arguments); if (S && P) hunSync(); }; }
{ const L0 = loadState; loadState = function () { HUN_K = ''; HUN_D = null; HUN_G = { key: '' }; HUN_R = { key: '' }; const r = L0.apply(this, arguments); HUN_K = ''; HUN_G = { key: '' }; HUN_R = { key: '' }; return r; }; }

/* ---------- 那一天：客人 ---------- */
// 一天排一次：你的同伴、處過的夥伴先，再照對你的好感、住得離他近不近；在顧店的、差役、節裡才來的不算
// 給 W 就照那一場算（訂酒席時先數一數，還沒寫進 S.hun）
function hunGuests(W) {
  const H = W || S.hun, key = [H.day, H.map, H.lv, H.at].join(); if (HUN_G.key === key) return HUN_G;
  const R0 = hunReach(H), [cx, cy] = H.at, bed = DEF[H.d].bed || H.door, L = [], F = HUN.FEAST[H.lv], used = new Set(), at = new Map(), noon = (H.day - 1) * 1440 + 720;
  for (const e of S.ents) {
    const d = DEF[e.def]; if (e.k !== 'npc' || e.dead || !d || e.def === H.d || e.st === 'h' || !d.bed || d.guard || d.flF || e.follow || e.hurt >= day() || (d.shop && isOpen(d.shop, noon)) || d.inn) continue;
    L.push([e.def, (S.yf && S.yf.m && S.yf.m[e.def] ? 60 : 0) + (e.aff || 0) + Math.max(0, 30 - Math.abs(d.bed[0] - bed[0]) - Math.abs(d.bed[1] - bed[1])) + strH('hun' + e.def) % 10, childIs(e)]);
  }
  L.sort((a, b) => b[1] - a[1]); const host = hunHost(H.d), ad = L.filter(q => !q[2] && q[0] !== host).slice(0, F[2]).map(q => q[0]), kd = L.filter(q => q[2]).slice(0, F[3]).map(q => q[0]);
  const seat = (id, L2) => { const s = L2.find(([x, y]) => { const X = cx + x, Y = cy + y, k = K(X, Y); return !used.has(k) && R0.has(k) && hunOpen(X, Y) && hunNoDoor(X, Y); }); if (s) { used.add(K(cx + s[0], cy + s[1])); at.set(id, [cx + s[0], cy + s[1], s[0] < 0 ? 1 : -1]); } };
  hunLay.table.concat(hunLay.silk, hunLay.lamp).forEach(([x, y]) => used.add(K(cx + x, cy + y)));
  const T = hunLay.table.slice(0, [2, 4, 6][H.lv]).filter(([x, y]) => R0.has(K(cx + x, cy + y))), S1 = [];
  for (const dx of [1, -1]) for (const [x, y] of T) S1.push([x + (x < 0 ? dx : -dx), y]); for (const [x, y] of T) S1.push([x, y + 1]);
  for (let r = 2; r < 9; r++) for (let y = 1; y < 8; y++) S1.push([-r, y], [r + 1, y]);
  if (L.some(q => q[0] === host)) seat(host, [[-1, 1], [2, 1]]);
  ad.forEach(id => seat(id, S1)); kd.forEach(id => seat(id, [[-1, 3], [2, 3], [-1, 5], [2, 5]].concat(S1)));
  return (HUN_G = { key, n: at.size, at, ad: [...at.keys()].filter(id => !kd.includes(id)), kd });
}
const hunIsGuest = (e) => hunGuests().ad.includes(e.def) || (e.yf && e.def !== S.hun.d);
const hunNeed = () => { const H = S.hun; return Math.min(HUN.FEAST[H.lv][4], new Set(hunGuests().ad.filter(id => S.ents.some(e => e.def === id && !e.dead)).concat(H.to)).size); };

/* ---------- 那一天：走位 ---------- */
let HUN_PF = -1;
// 你要成親的那個人走路，客人讓一步（換位），不會被人牆擋在外面
function hunStep(e, x, y) {
  const p = e._pt === K(x, y) && e._path, nk = p && p.length ? p[p.length - 1] : -1, o = nk >= 0 && Math.abs(nk % MW - e.x) + Math.abs((nk / MW | 0) - e.y) === 1 && entAt(nk % MW, nk / MW | 0);
  if (o && o !== P && o.k !== 'mon') { swapEnt(e, o); p.pop(); o._path = null; return true; } return stepTo(e, x, y, 12000);
}
// 走到那一格：一刻全場只找一條新路；遠又看不見的直接到；老是走不到就讓他到
function hunGo(e, x, y, fx, first) {
  if (e.st === 's') e.st = 'n';
  if (e.x === x && e.y === y) { if (fx) e.fx = fx; e.up = 0; e._hw = 0; return true; } if (P.x === x && P.y === y) return true;
  if ((mdist(e, { x, y }) > 14 && mdist(e, P) > 14 && Math.abs(P.x - x) + Math.abs(P.y - y) > 12 || e._hw > 14) && !entAt(x, y)) { e.x = x; e.y = y; e._path = null; e._hw = 0; ANIM.delete(e.id); return true; }
  if (!e._path || e._pt !== K(x, y) || !e._path.length) { if (HUN_PF === S.t && !first) return true; HUN_PF = S.t; }
  if (!(first ? hunStep(e, x, y) : stepTo(e, x, y, 12000))) e._hw = (e._hw || 0) + 1; return true;
}
const hunMats = (H) => [[H.at[0], H.at[1] + 1], [H.at[0] + 1, H.at[1] + 1]];
function hunSpouseTurn(e, H, m) {
  const [a, b] = HUN.H(hunRace(H.d)); if (H.st > 3 || m < a - 120 || m >= b) return false;
  if (!H.st) return hunGo(e, H.door[0], H.door[1], 1, 1);
  if (H.st === 2 && !H.po) { const q = hunMats(H).find(([x, y]) => !(P.x === x && P.y === y) && !(P.x !== H.at[0] && P.x !== H.at[0] + 1 && x === H.at[0])) || hunMats(H)[1]; const o = entAt(q[0], q[1]); if (o && o !== e && o !== P) placeNear(o, q[0], q[1] + 2);
    // 人多擠來擠去，走了幾刻還站不上去、或站好了又被擠開，就直接就位
    e._hq = e.x === q[0] && e.y === q[1] ? 0 : e._hq === 0 ? 9 : (e._hq || 0) + 1; if (e._hq > 5 && !entAt(q[0], q[1])) { UI.anim(e, e.x, e.y); e.x = q[0]; e.y = q[1]; e._path = null; }
    const r = hunGo(e, q[0], q[1], q[0] === H.at[0] ? 1 : -1, 1); if (e.x === q[0] && e.y === q[1]) e.up = 1; return r; }
  if (e.st === 's') e.st = 'n'; if (mdist(e, P) <= 1) { e.fx = P.x === e.x ? e.fx : Math.sign(P.x - e.x); e._hw = 0; return true; }
  const near = mdist(e, P) <= 3; if (!hunStep(e, P.x, P.y) && !near && (e._hw = (e._hw || 0) + 1) > 6) { yfNear(e); e._hw = 0; } return true;
}
function hunTurn(e, d) {
  const H = S.hun; if (!H || !H.day || H.day !== day() || !hunHere()) return false; const m = hunMin();
  if (e.def === H.d) return hunSpouseTurn(e, H, m);
  const [a, b] = HUN.H(hunRace(H.d)); if (m < a - 30 || m >= b || d.guard) return false; const g = hunGuests().at.get(e.def); if (!g || (HEAD && HEAD.e === e)) return !!g;
  if (H.st === 3 && !childIs(e) && !H.to.includes(e.def) && !e._hs && mdist(e, P) < 6 && strH(e.def + S.t) % 40 === 0) { e._hs = 1; say(e, '過來喝一杯！', { chat: 1 }); }
  return hunGo(e, g[0], g[1], g[2]);
}
npcActAdd(15, hunTurn);
// 白獸：行禮的時候跟在你們後面；沒事了就收走
DEF.hun_beast = { id: 'hun_beast', n: '白獸', role: '披著彩繩', spr: 's3cow', fur: '#f4efe4', lvl: 1, pos: [2, 2], rad: 1, lines: ['哞。', '（牠把頭湊過來，鈴鐺叮叮響。）'] };
npcActAdd(3, function hunAni(e) { if (e.def !== 'hun_beast') return false; if (mdist(e, P) > 2) { if (!stepTo(e, P.x, P.y, 12000) && mdist(e, P) > 7) yfNear(e); } return true; }, 1);
function hunBeastSync(H) {
  const on = !!H && !!H.po && H.st >= 1 && H.st <= 3, e = S.ents.find(q => q.def === 'hun_beast');
  if (on && !e) { const b = Object.assign(mkNpc(DEF.hun_beast), { k: 'ani' }); placeNear(b, H.at[0], H.at[1] + 3); S.ents.push(b); } else if (e && !on) S.ents = S.ents.filter(q => q !== e);
}

/* ---------- 那一天：三步 ---------- */
function hunGoHere(e) {
  const H = hunHere(), [a, b] = HUN.H(hunRace(H.d)), m = hunMin(); if (H.st || m < a || m >= b) return; H.st = 1; H.rb = day(); headClose(); UI.emote(e, '♥');
  say(e, '走吧，一起過去。'); log(`${DEF[H.d].n}換好了衣服，跟你並肩出門。場子在${dyDir(P, H.at)}邊的${hunWant(hunRace(H.d))}前。`, 'good'); UI.refresh();
}
function hunArrive(H) {
  const e = hunSpouse(); if (!e || !hunMats(H).some(([x, y]) => Math.abs(P.x - x) + Math.abs(P.y - y) <= 1) || mdist(e, P) > 3) return;
  H.st = 2; const W = LY_WHO[H.d].wed || {}; if (W.vow) say(e, chQuote(W.vow)); UI.stopAuto();
  log(H.po ? `到了。白獸牽過來了，領著牠繞一圈，把三根彩帶樁都繫上：先去${dyDir(P, H.po[0])}邊那根。` : `到了。站到毯子上，朝${hunWant(hunRace(H.d))}按 F，${HUN_RITE[hunRace(H.d)][1]}三次。`, 'good');
}
// 行一禮：你站在毯子上（白民是樁邊），他也到了
function hunRite(x, y, i) {
  const H = hunHere(), r = H ? hunRace(H.d) : 'human', [n, act, T] = HUN_RITE[r]; if (!H || H.st < 2) return UI.info(n, H && !H.st ? '客人都在等。先去門口接人。' : H ? '等兩個人都站上毯子。' : ODEF[O.HUN_ALTAR].n);
  if (H.st > 2) return UI.info(n, '禮行過了。' + (H.st === 3 ? '去敬客人一杯吧。' : ''));
  if (H.po && i === undefined) return UI.info(n, `三根彩帶樁，還有 ${3 - H.n} 根沒繫。下一根在${dyDir(P, H.po[H.n])}邊。`); if (H.po && i !== H.n) return UI.info('彩帶樁', i < H.n ? '繫好了，風一吹就飄。' : `順著圈子走，下一根在${dyDir(P, H.po[H.n])}邊。`);
  const e = hunSpouse(); if (!e || mdist(e, P) > (H.po ? 3 : H.n ? 2 : 1)) { passTime(HUN.RITE, { safe: 1 }); return log(`等${DEF[H.d].n}站好。`); }
  if (!H.po && !hunMats(H).some(([a, b]) => P.x === a && P.y === b)) return UI.info(n, '站到毯子上再行禮。');
  P.up = y < P.y ? 1 : 0; UI.bump(P, Math.sign(x - P.x), Math.sign(y - P.y)); UI.bump(e, 0, H.po ? 0 : -1); UI.emote(e, '♥'); UI.float(P.x, P.y, `${act} ${H.n + 1}／3`, '#ffd860'); log(T[H.n], 'good'); H.n++;
  if (r === 'yumin') hunFly('plume', x, y - 1, H.n === 3 ? 8 : 2); if (r === 'qigong' && H.n === 3) hunFly('bird', x + .5, y - 1, 1); if (r === 'fox') hunFly('lamp', x + .5, y - 1, 1);
  passTime(HUN.RITE, { safe: 1 }); if (H.n < 3) { if (H.po) log(`下一根樁在${dyDir(P, H.po[H.n])}邊。`, 'sys'); return UI.refresh(); }
  H.st = 3; const k = hunNeed(); hunSync(); if (!k) return hunDone(); log(`禮成！開席了。去敬客人一杯，敬 ${k} 位就算數。`, 'good'); UI.refresh();
}
for (const id of [O.HUN_ALTAR, O.HUN_PART]) Object.assign(ODEF[id], { use(x, y) { hunRite(x, y); }, hint() { const H = hunHere(), R1 = HUN_RITE[H ? hunRace(H.d) : 'human'], on = !!H && H.st === 2 && !H.po; return { how: '撞上去', act: on ? R1[1] : `看${R1[0]}`, t: '', st: on ? `${H.n}／3` : '', off: false }; } });
Object.assign(ODEF[O.HUN_POST], { use(x, y) { const H = hunHere(); hunRite(x, y, H && H.po ? H.po.findIndex(q => Math.abs(q[0] - x) + Math.abs(q[1] - y) <= 1) : 0); }, hint(k) { const H = hunHere(), on = H && H.st === 2 && !OVAR[k]; return { how: '撞上去', act: on ? '繫彩帶' : '看彩帶樁', t: '', st: on ? `${H.n}／3` : '', off: false }; } });
for (const id of [O.HUN_SILK, O.HUN_LAMP, O.HUN_TABLE]) Object.assign(ODEF[id], { use() { UI.info(ODEF[id].n, ODEF[id].t); }, hint() { return { how: '撞上去', act: '看' + ODEF[id].n, t: '', st: '', off: false }; } });
function hunToast(e) {
  const H = hunHere(); if (!H || H.st !== 3 || H.to.includes(e.def) || !hunIsGuest(e)) return; H.to.push(e.def); e.aff = Math.min(100, (e.aff || 0) + 2);
  const L = HUN_JOY[folkTemper(DEF[e.def])], r = hunRace(H.d), kin = HUN_JOY_R[r] && raceOf(e) === r && H.to.length % 2 === 0; this.line = `「${kin ? HUN_JOY_R[r] : L[strH(e.def) % L.length]}」`;
  UI.emote(e, '♥'); passTime(HUN.TOAST, { safe: 1 }); if (H.to.length >= hunNeed()) hunDone(); UI.refresh();
}
function hunCandy(e) { const H = hunHere(); if (!H || H.st < 2 || H.kd.includes(e.def)) return; H.kd.push(e.def); e.aff = Math.min(100, (e.aff || 0) + 3); UI.emote(e, '♥'); this.line = `「${HUN_KID[strH(e.def) % HUN_KID.length]}」`; log(`你抓了一把喜糖給${eName(e)}。`, 'good'); }
// 孩子只收 child.js 登記過的按鈕；那支排在這支後面
addEventListener('DOMContentLoaded', () => childCare('hun_candy'));
function hunDone() {
  const H = S.hun, d = H.d, F = HUN.FEAST[H.lv], W = LY_WHO[d].wed || {}, e = hunSpouse(), T = mapId() === H.map && townHere(); if (H.st === 4) return;
  H.st = 4; H.wd = day(); if (!lySet(d, 3, 'wed')) return; lyAdd(d, HUN.JOY, 'wed'); if (T) favorAdd(F[5], '辦喜事', T.id);
  if (mapId() === H.map) for (const id of hunGuests().at.keys()) { const g = S.ents.find(q => q.def === id); if (g) g.aff = Math.min(100, (g.aff || 0) + F[6]); }
  if (e) say(e, chQuote(W.feast || '以後，請多指教。')); log(`你跟${DEF[d].n}成親了。${mapId() === H.map ? '滿場的人都舉起了杯子。' : ''}`, 'good'); UI.float(P.x, P.y, '禮成', '#ffd860');
  save(); UI.refresh();
}
// 沒到：頭一次改期、第二次就算了
function hunLate(why) {
  const H = S.hun, d = H.d, wait = day() + HUN.LATE;
  if (why === 'miss' && H.miss) { hunOff(d, 'wed_miss'); return log(`喜桌又空擺了一天。${DEF[d].n}託人把話帶到：這門親事，算了吧。`, 'bad'); }
  H.day = hunFree(H.map, wait); H.st = 0; H.n = 0; H.to = []; H.kd = [];
  if (why === 'wanted') return log(`你正被通緝，喜事辦不成。${DEF[d].n}把日子往後挪到${hunDate(H.day)}。`, 'bad');
  H.miss = 1; lyAdd(d, HUN.MISS, 'wed_miss'); log(`喜桌擺了一天，你沒有來。${DEF[d].n}把日子改到${hunDate(H.day)}：再沒來，就不等了。`, 'bad');
}
// 每一刻看一次（人在哪張圖都算）
function hunTick() {
  const H = hunOn(); if (!H) return; const D = day(), t = S.t - hunT0(), [a, b] = HUN.H(hunRace(H.d)), nm = DEF[H.d].n, pl = HUN_PLACE[H.map] || '';
  if (H.st === 4) { if (hunHere() && hunMin() >= HUN.LAMP && hunMin() % 30 < 2 && H.nt !== S.t) { H.nt = S.t; hunFly('lamp', H.at[0], H.at[1], 7); if (!H.lm) { H.lm = 1; log('天黑了。客人一人放起一盞燈，慢慢飄到屋子上頭去。', 'good'); } } return; }
  if (t >= b) { if (H.st < 2) return hunLate('miss'); log('天晚了，剩下的酒大家自己喝。', 'sys'); return hunDone(); }
  if (H.day - 1 === D && H.ev !== D) { H.ev = D; log(`明天就是你跟${nm}的喜事，在${pl}。`, 'good'); }
  if (H.day !== D || t < HUN.DECO) return;
  if (P.wanted && !H.st) return hunLate('wanted');
  if (H.sd !== D) { H.sd = D; const c = yfCur(); if (c && c.def === H.d) yfHome(c, ''); log(`今天是你跟${nm}的喜事。${a > 600 ? '入夜（18:00）以後' : '早上八點以後'}，去${pl}接人${hunHere() ? `（家門口在${dyDir(P, H.door)}邊）` : ''}。${hunWet() ? '天氣不好，喜桌都撐起了布棚。' : ''}`, 'good'); }
  if (hunHere()) { hunBeastSync(H); if (H.st === 1) hunArrive(H); }
}
{ const M0 = mapTick; mapTick = function () { M0.apply(this, arguments); if (!S || S.over || lyOff()) return; if (S.hun && S.hun.day) hunTick(); if (S.hun && S.hun.po && !hunHere()) hunBeastSync(null); }; }
// 分開、成別的（別項改了狀態）：訂的日子跟著作廢
LY_HOOKS.stage.push((def, st) => { if (S.hun && S.hun.d === def && !st) hunClear(); });

/* ---------- 頭上的按鈕 ---------- */
Object.assign(HB, { hun_ask: ['hun_pei', '提親'], hun_info: ['hun_yu', '喜事'], hun_go: ['hun_yu', '迎親'], hun_date: ['hun_yu', '辦喜事'], hun_pei: ['hun_pei', '訂玉佩'], hun_take: ['hun_pei', '取玉佩'], hun_toast: ['wine', '敬酒'], hun_candy: ['nsa_candy', '發糖'] });
// 對象頭上那一顆：提親、喜事、迎親
function hunOpt(e) {
  const def = e.def, st = lyStage(def), H = hunHere(); if (!def || def !== lyCur()) return null;
  if (st === 1 && lyHearts(def) >= HUN.HEARTS) { const w = hunLack(def); return { act: 'hun_ask', label: '提親', extra: w || '一人一塊玉佩', dis: !!w }; }
  if (st !== 2 || (H && H.st)) return null; if (!H) return { act: 'hun_info', label: '喜事', extra: hunOn() ? hunDate(S.hun.day) : '還沒訂日子' };
  const [a, b] = HUN.H(hunRace(def)), m = hunMin(); return m < a || m >= b ? { act: 'hun_info', label: '喜事', extra: `今天 ${a / 60}:00 以後` } : { act: 'hun_go', label: '迎親', extra: '一起走過去' };
}
WK_TALK.push((e) => {
  const o = [], cur = lyCur(), st = lyStage(cur), H = hunHere(); if (!cur || e.k !== 'npc') return o;
  // 有邀約那一顆（love_play.js）的時候跟它同一個位子，見下面
  if (typeof lypMain !== 'function') { const m = hunOpt(e); if (m) o.push(m); }
  if (st === 2 && !hunOn() && e.def === hunHost(cur) && hunHome(cur) === mapId()) o.push({ act: 'hun_date', label: '辦喜事', extra: '選日子、選酒席' });
  if (HUN_JADE.includes(e.def) && st === 1) { const pj = S.hun && S.hun.pj; if (pj && pj.who === e.def) o.push({ act: 'hun_take', label: '取玉佩', extra: S.t < pj.t ? '明天早上好' : '做好了', dis: S.t < pj.t }); else if (!pj && !countItem('hun_pei')) o.push({ act: 'hun_pei', label: '訂一對玉佩', extra: `${HUN.FEE} 兩・帶一塊玉` }); }
  if (H && H.st === 3 && !childIs(e) && hunIsGuest(e)) { const did = H.to.includes(e.def); o.push({ act: 'hun_toast', label: '敬酒', extra: did ? '敬過了' : `${H.to.length}／${hunNeed()}`, dis: did }); }
  if (H && H.st >= 2 && childIs(e) && !H.kd.includes(e.def)) o.push({ act: 'hun_candy', label: '發糖', extra: '喜糖' });
  return o;
});
// 邀約、表白、提親同一個位子（love_play.js）：能做的時候換成這一顆，差東西的時候收在邀約那一圈裡；喜事當天不出門約會
addEventListener('DOMContentLoaded', () => {
  if (typeof lypMain !== 'function' || typeof lypOpts !== 'function') return; const M = lypMain, F = lypOpts;
  lypMain = function (e) { const H = hunHere(), m = hunOpt(e); if (H && H.st && H.st < 4 && e.def === H.d) return null; return m && (m.act === 'hun_go' || (m.act === 'hun_ask' && !m.dis)) ? m : M.apply(this, arguments); };
  lypOpts = function (e) { const o = F.apply(this, arguments), m = hunOpt(e); return m ? [Object.assign(m, { cls: 'new lypk' })].concat(o) : o; };
});
Object.assign(WK_ON, { hun_ask(e) { this.sub = 0; hunAsk.call(this, e); }, hun_pei: hunPeiOrder, hun_take: hunPeiTake, hun_toast: hunToast, hun_candy: hunCandy, hun_info(e) { this.sub = 0; hunInfo(e); }, hun_go(e) { hunGoHere(e); }, hun_date(e) { hunBook(e); } });

/* ---------- 那天的樣子：喜服、提燈、頭上的心 ---------- */
const HUN_LK = new WeakMap();
function hunRobe(L) {
  const r = hunRace(S.hun.d), k = L.race + r; let m = HUN_LK.get(L); if (m && m.k === k) return m.v;
  const v = Object.assign({}, L, { body: L.body === 'dress' || L.fem || L.sex === 'f' ? 'dress' : 'gown', cloth: HUN_C[r][0], trim: HUN_C[r][1], sash: HUN_C[r][1], outfit: '', hunR: 1 }); delete v.fem;
  HUN_LK.set(L, { k, v }); return v;
}
const hunRobed = () => { const H = S && S.hun; return !!H && H.rb === day() && !!H.d && !lyOff(); };
{ const L0 = lookOf; lookOf = function (e) { const L = L0.apply(this, arguments); return L && hunRobed() && e && e.def === S.hun.d ? hunRobe(L) : L; }; }
// 你的喜服蓋過甲衣帽盔與兵器，臉與頭髮照舊
let HUN_PL = [null, null, null];
{ const P0_ = plook; plook = function () { const L = P0_.apply(this, arguments); if (!hunRobed()) return L; if (HUN_PL[0] !== L || HUN_PL[1] !== S.hun.d) HUN_PL = [L, S.hun.d, hunRobe(plookOf(P.look, {}, {}, 0))]; return HUN_PL[2]; }; }
{ const D0 = drawEnt; drawEnt = function (e, p, now) {
  D0.apply(this, arguments); const H = S.hun; if (!H || H.rb !== day() || H.d === undefined || H.st !== 1 || e.def !== H.d || hunRace(H.d) !== 'fox') return;
  vg.drawImage(woIt('lamp', 0), Math.round(p[0] * 16 - camx) + (e.fx < 0 ? -5 : 9), Math.round(p[1] * 16 - camy));
}; }
// 該去找誰：等你接的人、還沒敬的客人，頭上一顆小心
{ const A0 = actMarks; actMarks = function (e, sx, dy) {
  A0.apply(this, arguments); const H = S.hun; if (!H || H.day !== day() || e.k !== 'npc' || (HEAD && HEAD.e === e) || !hunHere()) return;
  if ((!H.st && e.def === H.d && hunMin() >= HUN.H(hunRace(H.d))[0]) || (H.st === 3 && !childIs(e) && !H.to.includes(e.def) && hunIsGuest(e))) { const [g, c] = GLYPH.heart; glyph(g, c, sx + 6, dy - g.length - 3); }
}; }
