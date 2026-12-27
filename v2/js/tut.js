'use strict';
/* V2-RA／V2-PG 教學：兩段。
 * 一、西山道（map_xishan.js）：開場（intro.js）播完，人獨自在山道上，左上教學框只給一句目標與按鍵，東西都是自己撞出來學會的：
 *   看路牌、撿柴、採野莓、開背包吃、下雨發冷生火、撿樹枝裝上、打瘸腿的小狼、割肉、回火堆烤肉；前面車陷住了，跟車把式說話選「幫他推車」、推一把、上車進溪口村。
 *   每做完一步自己頭上冒一句心聲（done），不是只有框裡的數字跳。
 * 二、溪口村（map_xikou.js）：一步只教一件事、一個人一次只說一兩句：看地圖、賣東西、買乾糧、打狼（Z 架住）、村長的交代、上車往灰窯。
 * 第 37 批 7Q：教學不再用掉第一天整天——天剛亮（06:00）出發，下午到灰窯；刪了重複教同一件事的六步（推車三下→一下；採藥＝撿柴、煉藥＝烤肉、
 *   木人樁＝打狼時的 Z、空白鍵等與 R 歇腳＝生火那步的 R），等人的步驟人直接過來（村長、車把式），車在槐樹下放你下車。
 *   左上框照「段」算進度（TUT_SEG，六段），段裡的小步驟照舊一步一步帶。
 * 每一步：map 在哪張圖、who 交代的人（沒有＝自己來）、ask 他交代的話、goal／key 左上「教學」框寫的要做什麼、按哪個鍵、need() 做到沒（每次畫面更新都問）、
 * back 做到要回去找他交、give 交代時給你的東西（再找他一次會補給你）、gold 做完給的錢、praise 他誇的話、done 自己的心聲、start 輪到這一步時做的事（放狼、下雨…）。
 * 階段 ph：go 去找他（頭上黃色「！」加箭頭）→ do 去做（目標上一個跳動的箭頭）→ back 回去交。自己來的步驟一開始就是 do。
 * 做的事記在 S.tut.did，先做了也算，不鎖順序（計次的：Z、空白鍵輪到那一步才從 0 算）。
 * 存檔 S.tut = { v: 3, i 第幾步, ph, did, wolf／cub 那隻狼的 id, rain 西山道在下雨, re 重走 }；做完、或中途叫車把式直接走，到灰窯驛站後刪掉，記 S.flags.tutDone = 1（跳過的另記 tutSkip = 1）。
 * 舊存檔（沒有 v 的十步舊表、v: 2 的二十三步表）：讀檔時對到新表最接近的那一步（tutMigrate）。
 * 開新局：開場面板（input.js start 的 helpPanel(true)，選完樣子 plook.js 之後）換成開場動畫＋西山道的開場面板，可以「跳過教學，直接到灰窯鎮」。
 * 測試：ACT_FAST 或 window.NO_TUT 時照舊從灰窯鎮開始；newGame() 不帶參數也照舊。要教學用 newGame({ tut: 1 }) 或 tutStart()（不播開場）。 */

const TUT_GOLD = 46;   // 開局身上的錢；教學一路給的合起來 16，加上賣山貨、扣掉乾餅，到灰窯時約 60 兩（V2-7A：原本 20，走完只剩 46，比跳過的 60 兩還少；7Q 刪了煉藥、木人樁兩步的 12 兩，挪到開局）
const TUT_T0 = 360;    // 天剛亮（06:00）出發：走完到灰窯還是下午（7Q：原本 08:00 出發、第 2 日早上才到）
// 左上框的段（7Q：原本寫「教學 1／23」看起來很長）；每一步的 g 是第幾段
const TUT_SEG = ['走路、撿東西', '生火', '打獵、烤肉', '推車、搭車', '買賣', '防身、上路'];
const tutNpc = (id) => S.ents.find(e => e.def === id && !e.dead);
const tutCnt = (id) => countItem(id);
const tutArmed = () => !!(P.eq && P.eq.main);   // 開局身上沒兵器（鏽刃拿掉了）：手上有就算
const tutD = () => S.tut.did;
const tutWolfE = () => S.tut && S.ents.find(e => e.id === S.tut.wolf);
const tutCubE = () => S.tut && S.ents.find(e => e.id === S.tut.cub);
const tutNear = (pts) => pts.slice().sort((a, b) => mdist({ x: a[0], y: a[1] }, P) - mdist({ x: b[0], y: b[1] }, P));
const tutWood = () => tutCnt('wood') + tutCnt('wood_wet');
const XS_TREES = () => [[46, XS_PY(46) - 2], [47, XS_PY(47) + 2], [45, XS_PY(45) + 3]].filter(([x, y]) => OB[K(x, y)] === O.TREE);
let TUT_TREE = null;   // 北林路邊最近的一棵樹（教學撿柴的箭頭）
const tutSay = (t) => { say(P, t); log(t, 'good'); };   // 自己的心聲：頭上一句、日誌一行

const TUT = [
  /* ---------- 西山道：自己來 ---------- */
  { id: 'sign', g: 0, map: 'xishan', t: '走路、看路牌',
    goal: () => '往東走，撞一撞路邊的路牌，看上面寫什麼', key: '方向鍵或 WASD 走路（滑鼠點地面也行）；撞上東西就是看它、用它',
    need: () => !!tutD().sign, tgt: () => [XS_SIGN], done: '往東三里是溪口村。……天冷，肚子也空。先撿點柴。' },
  { id: 'wood', g: 0, map: 'xishan', t: '撿柴',
    goal: () => `撞路邊的樹撿柴（${Math.min(2, tutWood())}/2）`, key: '對著樹撞兩下（或站旁邊按 F）＝撿柴；頭上那圈條跑完才算，別亂動',
    need: () => tutWood() >= 2, tgt: () => tutNear(XS_TREES()).slice(0, 1), done: '兩根乾柴，夠生一堆火了。' },
  { id: 'fruit', g: 0, map: 'xishan', t: '採野果',
    goal: () => '撞路邊結紅果子的矮叢，採一把野莓', key: '撞野莓叢＝採；採到的東西會放進背包',
    need: () => tutCnt('berry') > 0 || !!tutD().eat, tgt: () => tutNear(XS_BERRY.filter(([x, y]) => OB[K(x, y)] === O.BERRY && !plantGone(K(x, y)))).slice(0, 1), done: '紅紅的，聞起來甜。' },
  { id: 'eat', g: 0, map: 'xishan', t: '吃東西', start() { P.sat = Math.min(P.sat, 30); },
    goal: () => '肚子咕咕叫了。打開背包，點野莓選「吃」', key: 'I 打開背包；點一樣東西，選「吃」',
    need: () => !!tutD().eat, tgt: () => [], done: '酸酸甜甜。肚子不叫了。' },
  { id: 'fire', g: 1, map: 'xishan', t: '生火取暖',   // 做完雨停、火旺起來（燒到四個時辰後）：撐到烤肉那一步
    start() { S.tut.rain = 1; WXT = -1; P.cold = Math.max(P.cold || 0, 30); log('天陰下來，飄起小雨。風一吹，身上發冷。', 'bad'); },
    goal: () => `下雨了，身上發冷。到路北的空地按 R 選「生火」${tutWood() < 2 ? `（柴 ${tutWood()}/2，撞樹再撿）` : ''}`, key: 'R 打開露宿選單→「生火」（要柴 2 根、火折子 1 個）',
    need: () => !!tutFireNear(), tgt: () => [XS_FIRE], fin() { S.tut.rain = 0; WXT = -1; const f = tutFireNear(); if (f) { f.until = Math.max(f.until, S.t + 240); fireSync(); } }, done: '火升起來了，身上慢慢暖了。雨也停了。' },
  { id: 'stick', g: 2, map: 'xishan', t: '撿兵器、裝上',
    start() { if (!tutArmed() && !tutCnt('xs_branch') && !S.gitems.some(g => g.id === 'xs_branch')) S.gitems.push({ x: XS_BRANCH[0], y: XS_BRANCH[1], id: 'xs_branch', n: 1, z: -1 }); },
    goal: () => tutCnt('xs_branch') ? '打開背包，點粗樹枝選「裝備」' : '路上躺著一根粗樹枝。走到它上面，按 G 撿起來', key: 'G 撿腳下的東西；I 背包→點它選「裝備」',
    need: tutArmed, tgt: () => (S.gitems.some(g => g.id === 'xs_branch') ? [XS_BRANCH] : []), done: '有根棍子在手，心裡踏實多了。' },
  { id: 'fight', g: 2, map: 'xishan', t: '打架', start() { tutCubSpawn(); },
    goal: () => '路上一隻瘸腿的小狼擋著。按 Q 握緊兵器，撞上去打牠', key: 'Q 握緊兵器；撞上去＝打一下。牠頭上的紅條是牠的血，打空就倒',
    need: () => !!tutD().cub, tgt: () => { const w = tutCubE(); return w && !w.dead ? [[w.x, w.y]] : []; }, done: '牠倒下了。手還在抖。' },
  { id: 'skin', g: 2, map: 'xishan', t: '割肉',
    goal: () => '撞小狼的屍體，割些肉下來（沒有刀，皮會割壞，肉還拿得到）', key: '對著屍體撞兩下（或站旁邊按 F）＝剝皮取肉，等條跑完',
    need: () => !!tutD().skin, tgt: () => { const w = tutCubE(); return w && w.dead ? [[w.x, w.y]] : []; }, done: '割下一塊肉。生的，得烤。' },
  { id: 'roast', g: 2, map: 'xishan', t: '烤肉',
    goal: () => tutFireNear() ? '回火堆，撞營火選「烹食」，把肉烤了' : '火滅了。按 R 再生一堆（柴不夠就撞樹撿）', key: '撞營火→「烹食」→挑烤肉，按「做」',
    need: () => !!tutD().roast, tgt: () => { const f = tutFireNear(); return [f ? [f.x, f.y] : XS_FIRE]; }, done: '肉烤好了，香得很。餓了就打開背包吃。……前面好像有車輪聲。' },
  /* ---------- 西山道：陷住的車 ---------- */
  { id: 'cart', g: 3, map: 'xishan', who: 'xs_driver', where: '前面路上，車停著的地方', t: '說話、選選項', goGoal: '前面傳來車聲，有人在喊。往東走，撞那個車把式跟他說話。',
    ask: '「哎，搭把手！車輪陷進泥坑了，我一個人推不動。」',
    goal: () => '他頭上冒出幾個選項，點「幫他推車」', key: '撞人＝說話；頭上的選項用滑鼠點，或按數字鍵',
    need: () => !!tutD().help, onWho: 1, praise: '「好人！你到車後頭推，我在前面拉。」' },
  { id: 'push', g: 3, map: 'xishan', who: 'xs_driver', where: '陷住的車旁邊', t: '推車', near: 1,
    ask: '「你到車後頭，撞車子推一把就出來了。」',
    goal: () => '撞車子推一把', key: '撞車＝推一把（頭上的條跑完才算）',
    need: () => (tutD().push || 0) >= 1, tgt: () => [XS_CART], praise: '「出來了！」' },
  { id: 'ride', g: 3, map: 'xishan', who: 'xs_driver', where: '車旁邊', t: '搭車', near: 1,
    ask: '「上車吧，捎你一程，三里路就到溪口村。」',
    goal: () => '撞車把式，選「上車」', key: '撞他→點「上車」', need: () => false, onWho: 1 },
  /* ---------- 溪口村 ---------- */
  { id: 'map', g: 4, map: 'xikou', t: '看地圖',
    goal: () => '按 M 打開地圖，看雜貨棚在哪', key: 'M 開地圖，再按一次或 Esc 關', need: () => !!tutD().map, tgt: () => [],
    done: '槐樹西邊那個棚子是雜貨郎。身上的山貨能換幾個錢。' },
  { id: 'sell', g: 4, map: 'xikou', who: 'xk_peddler', where: '雜貨棚（槐樹西邊）', t: '賣東西',
    ask: '「收山貨！點「買賣」，把背包裡的東西賣一樣給我。」',
    goal: () => '跟雜貨郎「買賣」，賣一樣東西給他', key: '撞他→「買賣」；背包那邊的東西點了就能賣',
    need: () => !!tutD().sell, onWho: 1, praise: '「成交。」' },
  { id: 'buy', g: 4, map: 'xikou', who: 'xk_peddler', where: '雜貨棚（槐樹西邊）', t: '買乾糧',
    get ask() { const e = tutNpc('xk_peddler'); return `「出門在外，乾糧要帶。乾餅${e ? ` ${buyPrice(e, 'bread')} 兩` : '不貴，'}一個，買一個吧。」`; },   // 照架上的價
    goal: () => `跟雜貨郎「買賣」，買一個乾餅${tutCnt('bread') ? '' : '（還沒買）'}`, key: '撞他→「買賣」；他那邊的貨點了就能買',
    need: () => !!tutD().buy, onWho: 1, praise: '「耐放，路上就靠它。獵戶在找你，說要教你兩手。」' },
  { id: 'wolf', g: 5, map: 'xikou', who: 'xk_hunter', where: '獵戶木屋（村西）', t: '打狼', give: [['xk_stick', 1], ['pot_hp', 1]], gold: 6,
    ask: '「山道上那隻是瘸的，不算數。真狼會撲：牠伏低身子要撲，那一下按 Z 架住，空了再打。聽——屋後林子邊來了一隻。這瓶藥帶著。」',
    goal: () => tutArmed() ? '到獵戶屋後的林子邊打那隻狼' : '打開背包，把硬木棍選「裝備」', key: 'Q 握緊兵器；牠要撲時按 Z 架住，再撞上去打；血少了 I 開背包喝藥',
    need: () => !!tutD().wolf, tgt: () => { const w = tutWolfE(); return w && !w.dead ? [[w.x, w.y]] : []; },
    get praise() { return `「${tutD().z ? '好！架得漂亮。' : '打贏了。下回牠伏低身子要撲，記得按 Z 架住，少挨一口。'}皮肉你自己留著。村長在找你。」`; } },
  { id: 'chief', g: 5, map: 'xikou', who: 'xk_chief', where: '老槐樹下', t: '村長的交代', come: 1, start() { tutBring('xk_chief'); },
    goGoal: '村長找過來了，撞他說話。', ask: '「要去灰窯鎮了？我囉嗦幾句。」',
    goal: () => '聽村長說灰窯鎮的事', key: '撞他說話', need: () => !!tutD().chief, gold: 10, tgt: () => [],
    praise: '「車軸換好了，車把式趕車來接你了。」' },
  { id: 'board', g: 5, map: 'xikou', who: 'xk_driver', where: '村東溪邊的車棚', t: '上車', come: 1, start() { tutBring('xk_driver'); },
    goGoal: '車把式趕著車過來了。撞他，選「上車」往灰窯鎮。', ask: '「車軸換好了！上車吧，兩個時辰就到灰窯。」',
    goal: () => '撞車把式，選「上車」往灰窯鎮', key: '撞車把式→「上車」', need: () => false, tgt: () => [] }
];
const tutAt = (id) => TUT.findIndex(s => s.id === id);
const tutCur = () => (S && S.tut && TUT[S.tut.i] && TUT[S.tut.i].map === mapId() ? TUT[S.tut.i] : null);
const tutFireNear = () => (S.fires || []).filter(f => fireState(f) === 'fire').sort((a, b) => mdist(a, P) - mdist(b, P))[0] || null;

/* ---------- 開局、跳過 ---------- */
function tutStart() {
  newGame();
  S.t = TUT_T0; P.gold = TUT_GOLD;
  for (const id of ['bread', 'pot_hp', 'blade_rust']) { const i = P.inv.findIndex(it => it.id === id); if (i >= 0) removeItem(i, P.inv[i].n); }   // 吃的自己採、藥自己煉、兵器自己撿
  if (!tutCnt('tinder')) addItem('tinder', 1);   // 身上的火折子（生火那一步用）
  P.sat = 50;
  S.log.length = 0;
  tutGo();
  log('你從西邊山裡出來，要到灰窯鎮討生活。天剛亮，山道上只有你一個人。', 'sys');
  save(); UI.refresh();
}
// 到西山道的西頭、教學從第一步起：開新局與重走共用（兩張圖都照開局重擺）
function tutGo(re) {
  if (S.maps) { delete S.maps.xikou; delete S.maps.xishan; }
  gotoMap('xishan', XS_ENTRY[0], XS_ENTRY[1]);
  S.tut = { v: 3, i: 0, ph: 'do', did: {} }; if (re) S.tut.re = 1;
  WXT = -1;   // 畫面的天候照時刻快取（render.js）：換了圖、同一刻也要重問
}
// 推完車：搭車進溪口村（小半個時辰），在槐樹下的空場放你下車（7Q：原本停在村東車棚，雜貨棚、獵戶都在村西，來回走掉兩個多時辰）
const XK_DROP = [52, 35];
function tutToVillage() {
  if (!S.tut || mapId() !== 'xishan') return;
  headClose(); closePanel(); coachScene();
  P._away = 1; passTime(20, { safe: 1, fat: 0 }); P._away = 0;
  if (S.over) return;
  gotoMap('xikou', XK_DROP[0], XK_DROP[1]); delete S.maps.xishan; unstick();
  S.tut.rain = 0;
  log('車輪轆轆，搖了不到半小時，進了溪口村，在老槐樹下停了一停。', 'sys');
  log('車把式：「車軸顛裂了，我去車棚換一根。你先在村裡轉轉，認認路。」', 'npc');
  S.tut.i = tutAt('map'); tutEnter();
  save(); UI.refresh();
}
// 等人的步驟不乾等（7Q）：這一步的人直接到你身邊（貼著最好，撞他就說話；不擋在屍體上，免得撞過去變成剝皮）
function tutBring(id) {
  const e = tutNpc(id); if (!e || mdist(e, P) <= 1) return;
  for (let r = 1; r <= 4; r++) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, 1], [-r, 1], [1, r], [1, -r]]) {
    const x = P.x + dx, y = P.y + dy;
    if (inb(x, y) && passable(x, y) && !entAt(x, y) && !corpseAt(x, y)) { e.x = x; e.y = y; e.st = 'n'; return; }
  }
}
/* ---------- 重走教學（說明頁「開始」那一頁的鈕）：不洗存檔，搭順路的車回西山道從頭走（不播開場）；錢不再給（S.tut.re） ---------- */
function retutWhy() {
  if (S.over) return '你倒下了';
  if (S.arrest || (P.law && P.law.case) || mapId() === 'front') return '關著或押在前線，走不開';
  if (!MAPS[mapId()].out) return '在地城裡，先出來';
  if (dangerNear()) return '附近有敵人，先脫身';
  if (S.sack && (S.sack.bags.some(sackWith) || (S.sack.cart && S.sack.cart.pull))) return '帶著麻布袋或板車，上不了車';
  if ((typeof jyLead === 'function' && jyLead()) || S.ents.some(e => e.follow && !e.dead)) return '有人跟著你，先讓他走';   // 跟著的人到村裡若走散，村子收掉時就沒了
  return '';
}
function retut() {
  if (retutWhy()) return false;
  headClose(); closePanel();
  if (typeof mountRiding === 'function' && mountRiding()) { mountArrive('hy'); log(`${S.mount.n}託人牽到灰窯驛站的拴馬樁拴著。`, 'sys'); }   // 馬不進山：回來的車就停那一站
  tutRide(); if (S.over || S.arrest) return false;
  log('你搭了順路的車往西，在西山道下了車，想把一路學的再走一遍。', 'sys');
  tutGo(1); save(); UI.refresh();
  return true;
}
const tutHere = () => !!(S && S.tut && (mapId() === 'xikou' || mapId() === 'xishan'));
const retutOpt = () => '<div style="display:grid;grid-template-columns:auto 1fr;gap:5px">' + (tutHere() ? optHTML({ act: 'retut', label: '不走了，回灰窯鎮', extra: '坐車回灰窯驛站' })
  : optHTML({ act: 'retut', label: '重走教學', extra: retutWhy() || '不動你的存檔，人和東西都照舊', dis: !!retutWhy() }))
  + optHTML({ act: 'intro', label: '重看開場' }) + '</div>';   // 兩顆擠在說明頁按鈕列的第三格（panels.js 1fr 1fr 2fr），不多一列
HELP_ON.retut = function () { if (tutHere()) return tutBoard(1); retut(); };
{ const NG0 = newGame; newGame = function (o) { if (o && o.tut) return tutStart(); return NG0(); }; }
const tutWant = () => !window.ACT_FAST && !window.NO_TUT && S && P && !S.tut && !(S.flags && (S.flags.tutDone || S.flags.tutSkip)) && mapId() === 'wild' && S.t === 480 && !S.turn;
function tutOpen() {
  const look = typeof plWant === 'function' && plWant();   // 先問：教學開局把時刻撥到 06:00，plWant 看的是 08:00 的新局
  tutStart();
  const pan = () => openPanel({
    render() {
      return { title: '西山道，天剛亮', body: `<p class="gw-who">你是${esc(P.name)}，要到灰窯鎮討生活。身上 ${P.gold} 兩、一個火折子。</p>
<p class="note">左上角寫著現在該做什麼；黃箭頭指著要去的地方。</p>
<div class="opts">${optHTML({ act: 'close', label: '上路' })}${optHTML({ act: 'skip', label: '跳過教學，直接到灰窯鎮' })}</div>` };
    },
    on: { skip() { closePanel(); tutSkipAll(); } }
  });
  const go = () => (introWant() ? introPlay(pan) : pan());
  if (look) plPanel(0, go); else go();   // V2-7A：先到西山道再選樣子（原本選樣子的面板蓋在灰窯鎮上、訊息列寫著 60 兩）
}
// 開場面板就跳過：照原本的開局（灰窯鎮、60 兩、醒來面板）
function tutSkipAll() {
  const lk = P.look; newGame(); if (lk) P.look = lk; S.flags.tutSkip = 1; S.log.length = 0; save(); UI.refresh(); UI.log(); helpPanel(true);   // 訊息列清掉：醒來面板已經寫了身上有什麼
}
{ const hp0 = helpPanel; helpPanel = function (first) { if (first && tutWant()) return tutOpen(); return hp0(first); }; }
// 還沒開始的新局（開場的面板都還沒按）不存檔：選樣子前就關掉或重新整理，下次照樣從頭開場（原本會直接站在灰窯鎮，教學、開場、醒來面板全沒了）
{ const sv0 = save; save = function () { if (tutWant()) { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* 照常 */ } return; } return sv0.apply(this, arguments); }; }

/* ---------- 上車：過場、到灰窯驛站（白天到） ---------- */
function tutBoard(skip) {
  if (S.over || S.arrest || !tutHere()) return;
  headClose(); closePanel();
  if (skip && !S.tut.re) { S.flags.tutSkip = 1; P.gold = Math.max(P.gold, 60); if (tutCnt('bread') < 2) addItem('bread', 2 - tutCnt('bread')); }   // 半路不學了：盤纏、乾糧補到跟開場就跳過的差不多（原本只剩開局的錢、沒吃的）
  if (!skip) delete S.flags.tutSkip;   // 重走到底：跳過的那次補學全了
  const mins = tutRide();
  if (S.over) return;
  const first = !S.tut.re; delete S.tut; S.flags.tutDone = 1;
  const c = COACH_STOPS.hy; gotoMap('wild', c.arr[0], c.arr[1]); delete S.maps.xikou; delete S.maps.xishan;
  unstick();
  log(`車輪轆轆，搖了${mins > 180 ? '一夜' : '約 2 小時'}，到了灰窯驛站。乘黃車往官道去了。`, 'sys');
  if (first) { const x = gdNow().find(r => r.go); if (x) trkSet(x.k, 1); }   // 教學剛完：「眼下」頭一條先替他勾上
  save(); UI.refresh();
  tutPanel('到了灰窯鎮', `車停在灰窯鎮南門外的驛站，候車牌旁邊。\n\n往北進南門就是鎮上：委託榜在鎮衙門口${boardOpen() ? `，開到 ${typeof Q_HOURS !== 'undefined' && Q_HOURS[1] ? hhmm(Q_HOURS[1]) : '20:00'}，這會兒還來得及揭一張` : ''}；客棧一晚 ${INN.rest} 兩。\n身上 ${P.gold} 兩。往後怎麼過，你自己拿主意。\n\n記不住的按 H 看說明。`, '下車');
}
// 坐車的過場與時間（溪口村⇄灰窯，約兩個時辰）：回坐了幾分鐘
function tutRide() {
  coachScene();
  let mins = 120; const h = (t) => Math.floor((t % 1440) / 60);
  if (h(S.t + mins) < 7 || h(S.t + mins) >= 18) { let t = S.t + mins; while (h(t) !== 8) t += 60 - (t % 60); mins = t - S.t; }   // 夜裡不趕路：車在路邊歇一夜，早上到
  P._away = 1; passTime(mins, { safe: 1, fat: 0, sleep: mins > 180 ? 1 : 0 }); P._away = 0;   // 歇一夜：在車上打盹，照睡著算飽食
  return mins;
}
// 一段話的面板（村長的交代、到站）：一段一個 <p>
function tutPanel(title, text, btn) {
  openPanel({ render() { return { title, body: text.split(/\n\n+/).map(t => `<p class="gw-who">${esc(t).replace(/\n/g, '<br>')}</p>`).join('') + `<div class="opts">${optHTML({ act: 'close', label: btn })}</div>` }; } });
}
// 說話的選項：溪口村的車把式「上車」（還沒做完是「不學了，直接上車」，按兩次確認）；山道上的車把式「幫他推車」「上車（往溪口村）」
Object.assign(HB, { xk_go: [HB.coach ? HB.coach[0] : 'ui_talk', '上車'], xs_help: ['ui_talk', '幫他推車'], xs_go: [HB.coach ? HB.coach[0] : 'ui_talk', '上車'] });
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || !S.tut || e.st === 's') return o;
  const cur = tutCur();
  if (e.def === 'xs_driver' && cur && cur.id === 'cart' && S.tut.ph === 'do') o.splice(1, 0, { act: 'xs_help', label: '幫他推車', extra: '車輪陷進泥坑了' });
  if (e.def === 'xs_driver' && cur && cur.id === 'ride') o.splice(1, 0, { act: 'xs_go', label: '上車（往溪口村）', extra: '不到半小時' });
  if (e.def !== 'xk_driver' || mapId() !== 'xikou') return o;
  const last = S.tut.i >= TUT.length - 1;
  o.splice(1, 0, { act: 'xk_go', label: last ? '上車（往灰窯鎮）' : '不學了，直接上車', extra: last ? '約 2 小時' : '跳過剩下的教學' });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  const cur = tutCur(), mine = cur && e && e.def === cur.who && e.st !== 's' && !e.down;
  const say0 = mine ? tutTalk(e) : null;
  ip0(e, say0 || line); if (mine) tutDraw();   // 話一說完目標框就換（不等下一回合）
  if (TUT_CHIEF) { TUT_CHIEF = 0; headClose(); tutPanel(DEF.xk_chief.n + '的交代', tutChiefTxt() + '\n\n' + TUT[tutAt('chief')].praise, '記住了'); return; }
  if (!HEAD || HEAD.e !== e || !HEAD.on || !S.tut) return;
  if (e.def === 'xs_driver') {
    HEAD.on.xs_help = function () { tutD().help = 1; headClose(); UI.refresh(); };
    HEAD.on.xs_go = function () { tutToVillage(); };
    return;
  }
  if (e.def !== 'xk_driver') return;
  HEAD.on.xk_go = function () {
    if (S.tut.i >= TUT.length - 1) return tutBoard(0);
    if (!this.sure) { this.sure = 1; this.line = '「真不學了？路上出了事我可不管。」（再按一次「不學了，直接上車」就走）'; return; }
    tutBoard(1);
  };
}; }

/* ---------- 說話：交代、補東西、交差 ---------- */
function tutGive(st) { const got = []; for (const [id, n] of st.give || []) if (tutCnt(id) < n && !(id === 'xk_stick' && tutArmed())) { addItem(id, n - tutCnt(id)); got.push(ITEMS[id].n); } if (got.length) log(`拿到了${got.join('、')}。`, 'good'); }
// 跟這一步的人說話：回傳他說的那句（null＝照平常）
function tutTalk(e) {
  const T = S.tut, st = TUT[T.i];
  if (st.id === 'board') return st.ask + '（選「上車」）';
  if (st.id === 'ride') return st.ask + '（選「上車」）';
  if (st.id === 'chief') { tutChief(e); TUT_CHIEF = 1; return st.ask; }
  let line = '';
  if (T.ph === 'go') { T.ph = 'do'; line = st.ask; tutAsked(st); }
  else if (T.ph === 'do' && !st.need()) { line = st.ask; tutGive(st); return line; }   // 再問一次：重說一遍，用掉的補給你
  if (T.ph === 'do' && st.need()) T.ph = st.back ? 'back' : 'do';
  if (T.ph === 'back' || (T.ph === 'do' && st.need())) { line = (line ? line + '\n' : '') + tutFinish(e); return line; }
  return line;
}
function tutAsked(st) {
  tutGive(st);
  if (st.id === 'wolf') tutWolfSpawn();
  log(`${tutSegTag()}・${st.t}：${st.goal()}`, 'sys');
}
// 「教學 2/6」：照段算（TUT_SEG）
const tutSegTag = () => `教學 ${TUT[S.tut.i].g + 1}/${TUT_SEG.length}`;
// 輪到第 T.i 步：有人交代的先去找他（go），自己來的直接做（do）
function tutEnter() {
  const T = S.tut, st = TUT[T.i]; if (!st) return;
  T.ph = st.who ? 'go' : 'do';
  if (st.start) st.start();
  if (!st.who) log(`${tutSegTag()}・${st.t}：${st.goal()}`, 'sys');
}
// 做完這一步：交東西、給錢、誇一句（自己來的：頭上冒一句心聲）；下一步的人就在旁邊，直接交代
function tutFinish(e) {
  const T = S.tut, st = TUT[T.i];
  if (st.take) takeItems(st.take[0], st.take[1]);
  if (st.fin) st.fin();
  const g = T.re ? 0 : st.gold || 0; P.gold += g;   // 重走不再給錢（開局的盤纏只給一次）
  const segEnd = !TUT[T.i + 1] || TUT[T.i + 1].g !== st.g;
  log(`做完了：${st.t}${segEnd ? `（教學 ${st.g + 1}/${TUT_SEG.length}「${TUT_SEG[st.g]}」學完了）` : ''}${g ? `。拿到 ${g} 兩` : ''}。`, 'good');
  if (!st.who) tutSay(st.done);
  T.i++; tutEnter();
  let line = st.praise || '';
  const nx = TUT[T.i], who = nx && nx.who && tutNpc(nx.who);
  if (nx && nx.lead) line += '\n' + nx.lead;
  if (nx && who && (nx.who === st.who || nx.near) && mdist(who, P) <= 4 && nx.id !== 'chief') { T.ph = 'do'; line += (line ? '\n' : '') + nx.ask; tutAsked(nx); if (e !== who) say(who, nx.ask); }
  UI.refresh();
  return line;
}
function tutChief(e) {
  const T = S.tut; T.ph = 'do';
  T.did.chief = 1; tutFinish(e);
}
let TUT_CHIEF = 0;   // 剛跟村長說完：頭上的話換成一張面板（話長）
function tutChiefTxt() {
  return `「到了灰窯鎮，記著幾件事：\n\n・鎮衙門口有委託榜，撞上去揭榜接活，做完回去領賞。缺錢就靠它。\n・鐵鋪、藥鋪、皮匠鋪各有各的行會，入了會有活幹、有門路。\n・南門外的驛站有乘黃車，往官道、渡陰關、鎮西城都有車。\n・客棧一晚 ${INN.rest} 兩；天黑了別在野外亂走。\n・記不住就按 H，說明裡什麼都寫著。${S.tut && S.tut.re ? '」' : '\n\n這十兩你拿著，算村裡湊的盤纏。」'}`;
}
// 推車（撞陷住的車）：教學到這一步才推得動；回 true＝這一撞教學接手了
function tutPush() {
  const st = tutCur(); if (!st || st.id !== 'push' || S.tut.ph !== 'do' || (tutD().push || 0) >= 3) return false;
  actRing(20, '推車', () => {
    if (!passTime(20, { fat: 1 })) return;
    const n = tutD().push = (tutD().push || 0) + 1;
    say(P, ['嘿——！', '再來！', '起——！'][n - 1] || '嘿！'); if (n >= 3) UI.float(XS_CART[0], XS_CART[1], '車輪出來了', '#ffd84a');
    UI.refresh();
  });
  return true;
}

/* ---------- 舊存檔：十步的舊表（沒有 v）、二十三步的表（v: 2）對到新表最接近的一步 ---------- */
const TUT_OLD = { wood: 'map', food: 'buy', herb: 'wolf', stick: 'wolf', wolf: 'wolf', skin: 'chief', roast: 'chief', rest: 'chief', chief: 'chief', board: 'board' };
const TUT_OLD_IDS = ['wood', 'food', 'herb', 'stick', 'wolf', 'skin', 'roast', 'rest', 'chief', 'board'];
const TUT_V2 = ['sign', 'wood', 'fruit', 'eat', 'fire', 'stick', 'fight', 'skin', 'roast', 'cart', 'push', 'ride', 'map', 'sell', 'buy', 'herb', 'brew', 'guard', 'wolf', 'wait', 'rest', 'chief', 'board'];
const TUT_GONE = { herb: 'wolf', brew: 'wolf', guard: 'wolf', wait: 'chief', rest: 'chief' };   // 7Q 刪掉的步驟：接到下一個還在的
function tutMigrate() {
  const T = S.tut; if (!T || T.v === 3) return;
  const was = T.v === 2 ? TUT_V2[T.i] || 'board' : TUT_OLD[TUT_OLD_IDS[T.i]] || 'map', id = TUT_GONE[was] || was, st = TUT[tutAt(id)];
  T.i = tutAt(id); T.did = T.did || {};
  if (!T.v || id !== was) T.ph = st.who ? 'go' : 'do';
  else if (T.ph === 'back' && !st.back) T.ph = 'do';   // 打狼不再回去交：做到了就自己收（tutTick）
  T.v = 3;
}
{ const ls0 = loadState; loadState = function (o) { const r = ls0(o); if (r !== false && S && S.tut) tutMigrate(); return r; }; }

/* ---------- 每次畫面更新：做到了沒、那隻狼還在不在 ---------- */
function tutTick() {
  const st = tutCur(); if (!st || S.over) return;
  const T = S.tut;
  // 教學的那個人（和借宿的大娘）不去睡：夜裡也找得到人，不會卡到天亮
  for (const id of st.who ? [st.who, 'xk_innwife'] : []) { const w = tutNpc(id); if (w) { if (w.st === 's') w.st = 'n'; w.awake = S.t + 120; } }
  // 這一步的人走到你身邊（或本來就在旁邊）：直接交代
  if (T.ph === 'go' && st.near && !st.come) { const e = tutNpc(st.who); if (e && e.st === 'n' && mdist(e, P) <= 2) { T.ph = 'do'; say(e, st.ask); log(`${DEF[st.who].n}：${st.ask}`, 'npc'); tutAsked(st); } }
  if (st.id === 'wolf' && T.ph === 'do' && !T.did.wolf) { const w = tutWolfE(); if (!w || (w.dead && !w.cp)) tutWolfSpawn(); }
  if (st.id === 'fight' && !T.did.cub) { const w = tutCubE(); if (!w || (w.dead && !w.cp)) tutCubSpawn(); }
  if (st.id === 'skin' && !T.did.skin) { const w = tutCubE(); if (!w || !isCorpse(w)) { T.i--; T.ph = 'do'; T.did.cub = 0; tutCubSpawn(); log('小狼的屍體不見了。路那頭又一瘸一拐地來了一隻。', 'sys'); } }
  if (T.ph !== 'do' || !st.need()) return;
  if (st.back) { T.ph = 'back'; log(`做到了。回去找${DEF[st.who].n}。`, 'sys'); return; }
  const e = st.who && tutNpc(st.who), line = tutFinish(e).replace(/\n/g, '');
  if (!e || !line) return;
  if (mdist(e, P) <= 8) say(e, line);
  log(`${DEF[st.who].n}${mdist(e, P) <= 8 ? '' : '遠遠喊'}：${line}`, 'npc');
}
function tutWolfSpawn() {
  const T = S.tut, old = tutWolfE(); if (old && !old.dead) return;
  const o = XK_FIRE;   // 獵戶屋後的林子邊（7Q：原本在村西北角，走過去就小半個時辰）
  let at = o; for (let r = 0; r < 4 && (!passable(at[0], at[1]) || entAt(at[0], at[1])); r++) at = [o[0] + r, o[1] + 1];
  const e = spawnFoe('wolf', at[0], at[1]); e.hp = e.mhp = 14; e.tutWolf = 1; T.wolf = e.id;   // 比山道上那隻難一點
}
function tutCubSpawn() {
  const T = S.tut, old = tutCubE(); if (old && !old.dead) return;
  let at = XS_CUB; for (let r = 1; r < 5 && (!passable(at[0], at[1]) || entAt(at[0], at[1]) || (P.x === at[0] && P.y === at[1])); r++) at = [XS_CUB[0] + r, XS_PY(XS_CUB[0] + r)];
  const e = spawnFoe('xs_cub', at[0], at[1]); e.tutCub = 1; T.cub = e.id;
}
KILL_HOOKS.push((e) => { if (S.tut && e.tutWolf) S.tut.did.wolf = 1; if (S.tut && e.tutCub) S.tut.did.cub = 1; });
SKIN_HOOKS.push(() => { if (S.tut) S.tut.did.skin = 1; });
{ const u0 = useItem; useItem = function (idx) { const it = P.inv[idx], id = it && it.id, n0 = id ? tutCnt(id) : 0; const r = u0(idx); if (S.tut && id && ITEMS[id].t === 'food' && tutCnt(id) < n0) { S.tut.did.eat = 1; UI.refresh(); } return r; }; }
{ const d0 = defendTurn; defendTurn = function () { if (S.tut) S.tut.did.z = 1; return d0.apply(this, arguments); }; }   // 按過 Z：獵戶那句照實誇
{ const cm0 = craftMake; craftMake = function (c) { const r = cm0(c); if (r && S.tut && c) { if (c.sk === 'yao') S.tut.did.brew = 1; if (c.sk === 'peng') S.tut.did.roast = 1; UI.refresh(); } return r; }; }
{ const s0 = sell; sell = function (e, idx, n) { const g = P.gold, r = s0(e, idx, n); if (S.tut && P.gold > g) { S.tut.did.sell = 1; UI.refresh(); } return r; }; }
{ const b0 = buy; buy = function (e, i, n) { const g = P.gold, r = b0(e, i, n); if (S.tut && P.gold < g) { S.tut.did.buy = 1; UI.refresh(); } return r; }; }
{ const m0 = mapPanel; mapPanel = function () { const r = m0.apply(this, arguments); if (S.tut) { S.tut.did.map = 1; tutTick(); tutDraw(); } return r; }; }
// 撞路牌＝看路牌
{ const io0 = interactObj; interactObj = function (x, y) { const sg = S.tut && OB[K(x, y)] === O.SIGN, r = io0.apply(this, arguments); if (sg) { S.tut.did.sign = 1; setTimeout(() => UI.refresh(), 0); } return r; }; }   // 等撞完（act.js objBump 把最後一行日誌冒在路牌上）才換步，路牌上的泡泡留著路牌的字
// 村裡按 R：屋裡直接坐下歇一個時辰（不開露宿選單）
{ const r0 = rest; rest = function (sit) {
  if (mapId() === 'xikou' && !sit && BIN[K(P.x, P.y)] >= 0) sit = 1;
  return r0(sit);
}; }
// 木人樁：撞一下打一下（要拿著兵器）
Object.assign(ODEF[O.XK_DUMMY], {
  use(x, y) {
    if (!P.eq || !P.eq.main) return log('空著手打樁？先打開背包（I）把兵器裝上。', 'bad');
    UI.bump(P, Math.sign(x - P.x), Math.sign(y - P.y)); milChips(x, y, 4, performance.now()); UI.float(x, y, '啪', '#e8d8b0');
    if (S.tut) S.tut.did.dummy = (S.tut.did.dummy || 0) + 1;
    log('你對著木人樁打了一棍，木屑飛了起來。'); endTurn();
  },
  hint() { return { how: '撞上去', act: '打木人樁', t: '', st: '', off: false }; }
});
// 教學的人走過來找你（村長）
{ const nt0 = npcTurn; npcTurn = function (e) {
  const st = tutCur();
  // 到斜對角也算到了：貼不上來（桌椅擋著）時別繞一大圈又走開。到了就站著等你撞他（V2-YB：原本到了就落回作息往回走一步、下一步又走過來，一步來一步去，歇一個時辰正好停在兩格外）
  if (st && st.come && S.tut.ph === 'go' && e.def === st.who && e.st === 'n' && !e.down && !P._away) { if (Math.max(Math.abs(e.x - P.x), Math.abs(e.y - P.y)) > 1) stepTo(e, P.x, P.y, 1200); return; }
  return nt0(e);
}; }
// 教學時右邊的「眼下」先收起來（教學框已經寫了要做什麼）
{ const gn0 = gdNow; gdNow = function () { return tutCur() ? [] : gn0(); }; }

/* ---------- 畫面：左上的教學框、目標上的箭頭、人頭上的「！」、小地圖的黃點 ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
#tutbox { position: absolute; left: 12px; top: 12px; width: 212px; padding: 7px 10px 8px; display: grid; gap: 4px; pointer-events: none; }
#tutbox[hidden] { display: none; }
#tutbox .th { display: flex; justify-content: space-between; align-items: baseline; font: 700 13px var(--f-ui); color: #ffd84a; letter-spacing: .1em; }
#tutbox .th small { color: var(--muted); letter-spacing: 0; font-weight: 500; }
#tutbox .tg { font: 15px/1.45 var(--f-story); color: var(--paper); }
#tutbox .tk { font: 12px/1.45 var(--f-ui); color: #cfe3d0; padding: 3px 6px; background: #0f1a20; border-left: 2px solid #ffd84a; }
</style>`);
document.getElementById('app').insertAdjacentHTML('beforeend', '<section id="tutbox" class="card" aria-label="教學" aria-live="polite" hidden></section>');
function tutDraw() {
  const box = document.getElementById('tutbox'), st = tutCur();
  if (!st) { box.hidden = true; return; }
  const T = S.tut, n = st.who ? DEF[st.who].n : '', rn = st.who ? (DEF[st.who].role || '').replace(/^.*的/, '') + n : '', who = st.who && tutNpc(st.who), sleep = who && who.st === 's';
  const goal = T.ph === 'go' ? (st.goGoal || (st.come && !sleep ? `${rn}正朝你走過來，等他一下，或迎上去撞他說話。` : `去找${rn}說話（${st.where}）。`)) : T.ph === 'back' ? `做到了，回去找${rn}。` : st.goal();
  const key = T.ph === 'do' ? st.key : st.come && T.ph === 'go' ? '空白鍵等一回合；撞上他就是說話' : trkOn('tut') ? '跟著黃箭頭走；撞上他就是說話' : '撞上他就是說話（右邊「眼下」打勾才有箭頭）';
  box.innerHTML = `<div class="th"><span>${tutSegTag()}・${esc(TUT_SEG[st.g])}</span>${n ? `<small>${esc(n)}</small>` : ''}</div><div class="tg">${hl(goal)}${sleep && T.ph !== 'do' ? '（他睡了，天亮再找他）' : ''}</div><div class="tk">${esc(key)}</div>`;
  box.hidden = false;
}
// 現在要標的：人（頭上「！」）或格子（跳動的箭頭）
function tutTargets() {
  const st = tutCur(); if (!st) return { e: null, at: [] };
  const T = S.tut, e = (st.who && tutNpc(st.who)) || null;
  if (T.ph !== 'do') return { e, at: [] };
  return { e: st.onWho ? e : null, at: st.tgt ? st.tgt() : [] };   // onWho：要對他做的事（買賣、選選項）：人頭上照樣標
}
{ const rh0 = refreshHUD; refreshHUD = function () { const r = rh0.apply(this, arguments); if (S && P) { tutTick(); tutDraw(); } return r; }; }
{ const am0 = actMarks; actMarks = function (e, sx, dy, now) {
  const t = S.tut && tutTargets();
  if (t && t.e === e) { const r = GLYPH.warn[0]; glyph(r, ((now / 300) | 0) % 2 ? '#ffe7a0' : '#ffd84a', sx + 8 - (r[0].length >> 1), dy - r.length - 3); return; }
  return am0(e, sx, dy, now);
}; }
function tutFx(now, x0, y0, x1, y1, na, post) {
  if (!post || !S.tut || !trkOn('tut')) return;   // V2-BB：右邊「眼下」教學那一列的勾點掉就不畫
  const t = tutTargets();
  // 要找的人也標箭頭（頭上的「！」之上）——只有「！」時人不在眼前就不知道往哪走
  for (const p of t.at.concat(t.e ? [[t.e.x, t.e.y, 14]] : [])) wayPoint(now, p[0], p[1], p[2]);
}
// 一個目標的黃箭頭（教學與 wayfind.js 的指路共用）：x, y 格（可帶小數）、lift 往上抬幾點（人頭上）。
// 在畫面裡：目標上方跳動、朝下；不在：玩家身邊一個指過去的（放在畫面邊上會被小地圖、狀態列蓋住）
function wayPoint(now, x, y, lift, ic) {   // ic：箭頭旁的小圖示（wayfind.js wayIco）
  const bob = Math.round(Math.sin(now / 180) * 2), cx = x * 16 + 8 - camx, cy = y * 16 - 10 - (lift || 0) - camy + bob;
  if (cx >= 4 && cx <= VW - 4 && cy >= 4 && cy <= VH - 4) { tutArrow(cx, cy, 0, 1); return wayIco(cx, cy - 19, ic); }
  const px = P.x * 16 + 8 - camx, py = P.y * 16 + 6 - camy, dx = cx - px, dy = cy - py, d = Math.hypot(dx, dy) || 1, r = 26 + bob;
  tutArrow(px + dx / d * r, py + dy / d * r, dx, dy); wayIco(px + dx / d * (r + 17), py + dy / d * (r + 17), ic);
}
// 黃色箭頭，尖端朝 (dx, dy)
function tutArrow(x, y, dx, dy) {
  const a = Math.atan2(dy, dx), g = vg; g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(a - Math.PI / 2);
  g.fillStyle = '#0d141a'; g.beginPath(); g.moveTo(0, 8); g.lineTo(-7, -2); g.lineTo(-3, -2); g.lineTo(-3, -9); g.lineTo(3, -9); g.lineTo(3, -2); g.lineTo(7, -2); g.closePath(); g.fill();
  g.fillStyle = '#ffd84a'; g.beginPath(); g.moveTo(0, 6); g.lineTo(-5, -1); g.lineTo(-2, -1); g.lineTo(-2, -8); g.lineTo(2, -8); g.lineTo(2, -1); g.lineTo(5, -1); g.closePath(); g.fill();
  g.restore();
}
MAPS.xikou.fx = MAPS.xishan.fx = tutFx;
{ const dm0 = drawMini; drawMini = function () {
  dm0(); if (!S || !tutCur() || !trkOn('tut')) return;
  const t = tutTargets(), pts = t.at.concat(t.e ? [[t.e.x, t.e.y]] : []);
  for (const [x, y] of pts) wayDot(x, y);
}; }
// 小地圖上的黃點（wayfind.js 共用）
function wayDot(x, y) { mctx.fillStyle = '#0d141a'; mctx.fillRect(x - 2, y - 2, 5, 5); mctx.fillStyle = '#ffd84a'; mctx.fillRect(x - 1, y - 1, 3, 3); }
// 北林路邊最近的一棵樹（換到溪口村那張圖時找一次）
{ const ma0 = mapArrays; mapArrays = function (id) {
  ma0(id); if (id !== 'xikou') return;
  let best = null, bd = 1e9; for (let y = 20; y < 30; y++) for (let x = 44; x < 62; x++) { const o = OB[K(x, y)]; if (o !== O.TREE && o !== O.PINE) continue; const d = Math.abs(x - 53) + Math.abs(y - 27); if (d < bd && DIRS.some(([a, b]) => passable(x + a, y + b))) { bd = d; best = [x, y]; } }
  TUT_TREE = best;
}; }
