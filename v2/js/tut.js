'use strict';
/* V2-RA 新手村的教學：一步一個人，那人用說話交代你做一件事（為什麼要做也說），你做到了他誇一句、給一點錢，再帶出下一個人。
 * 每一步：who 交代的人、ask 他交代的話、goal／key 左上「教學」框寫的要做什麼、按哪個鍵、need() 做到沒（每次畫面更新都問）、
 * back 做到要回去找他交（撞他說話）、give 交代時給你的東西（再找他一次會補給你：用掉、丟了都救得回來）、gold 做完給的錢、praise 誇的話。
 * 階段 ph：go 去找他（頭上黃色「！」加箭頭，不在畫面裡時人身邊有箭頭指過去，小地圖上一個黃點）→ do 去做（目標上一個跳動的箭頭）→ back 回去交。
 * 做的事記在 S.tut.did（吃過、煉過、剝過、烤過、歇過、打樁幾下、狼死了），先做了也算，不鎖順序。
 * 存檔 S.tut = { i 第幾步, ph, did, wolf 那隻狼的 id }；做完、或中途叫車把式直接走，到灰窯驛站後刪掉，記 S.flags.tutDone = 1（跳過的另記 tutSkip = 1）。
 * 開新局：開場面板（input.js start 的 helpPanel(true)）換成溪口村的開場，可以「跳過教學，直接到灰窯鎮」。
 * 測試：ACT_FAST 或 window.NO_TUT 時照舊從灰窯鎮開始；newGame() 不帶參數也照舊。要教學用 newGame({ tut: 1 }) 或 tutStart()。 */

const TUT_GOLD = 20;   // 開局身上的錢；教學一路給的合起來約 40，到灰窯時跟原本的 60 兩差不多
const tutNpc = (id) => S.ents.find(e => e.def === id && !e.dead);
const tutCnt = (id) => countItem(id);
const tutStick = () => !!(P.eq && (P.eq.main === 'xk_stick' || (S.tut.re && P.eq.main)));   // 重走的老手：手上已有兵器就算
const tutD = () => S.tut.did;
const tutWolfE = () => S.tut && S.ents.find(e => e.id === S.tut.wolf);
let TUT_TREE = null;   // 北林路邊最近的一棵樹（教學撿柴的箭頭）

const TUT = [
  { id: 'wood', who: 'xk_driver', where: '村東溪邊的車棚', t: '撿柴',
    go: '出客店門往東，到溪邊的車棚找車把式。', goKey: '方向鍵或 WASD 走路（滑鼠點地面也行）；撞上人就是跟他說話',
    ask: '「醒啦？昨晚過溪那段把車軸顛斷了，得削根新的，還要生火把木頭烤彎。你閒著也是閒著，去北邊林子撿三根柴來——對著樹撞過去就是撿柴。」',
    goal: () => `去北林撿柴，帶 3 根回來給車把式（${Math.min(3, tutCnt('wood'))}/3）`, key: '撞樹＝撿柴（頭上轉一圈條，別亂動）',
    need: () => tutCnt('wood') >= 3, back: 1, take: ['wood', 3], gold: 8, tgt: () => tutCnt('wood') < 3 && TUT_TREE ? [TUT_TREE] : [],
    praise: '「好柴，夠乾！這幾兩拿著，不白使喚你。」' },
  { id: 'food', who: 'xk_peddler', where: '雜貨棚（槐樹西邊）', t: '買乾糧、吃東西', lead: '「車上兩個時辰，到了灰窯還得找地方落腳，肚子不能空著。去雜貨棚找貨郎買幾個乾餅。」',
    ask: '「要乾糧？乾餅三兩一個，耐放，路上就靠它。點「買賣」挑貨，買了先吃一個墊墊。」',
    goal: () => `跟雜貨郎「買賣」買乾餅，再打開行囊吃一個${tutCnt('bread') ? '' : '（還沒買）'}`, key: '撞他→「買賣」；I 開行囊，點乾餅選「吃」',
    need: () => !!tutD().eat, gold: 0, tgt: () => [],
    praise: '「吃飽了才有力氣。對了，藥婆說她止血草用完了，你去幫個忙，她會謝你。」' },
  { id: 'herb', who: 'xk_herbwoman', where: '藥婆草屋（槐樹東邊）', t: '採藥、煉藥',
    ask: '「止血草用完了，北林裡就有，葉子背面帶紅的那種。採兩把回來，借我的藥爐煉一瓶金創藥水，藥你留著——路上磕了碰了用得著。」',
    goal: () => tutCnt('herb_zx') < 2 && !tutD().brew ? `去北林採止血草（${Math.min(2, tutCnt('herb_zx'))}/2）` : '回藥婆草屋，撞藥爐，照方子煉一瓶金創藥水',
    key: '撞發亮的草叢＝採藥；撞藥爐開煉藥面板，按「煉」', need: () => !!tutD().brew, gold: 8,
    tgt: () => tutCnt('herb_zx') < 2 ? tutHerbs() : [[62, 31]],
    praise: '「煉得不錯，火候剛好。獵戶在找你，說路上不太平，要教你兩手。」' },
  { id: 'stick', who: 'xk_hunter', where: '獵戶木屋（村西）', t: '裝備、打木人樁', give: [['xk_stick', 1]],
    ask: '「要去灰窯？這一路林子裡有狼。空著手可不行，這根棗木棍拿去，打開行囊選「裝備」。先對著木人樁打三下，手熟了再說。」',
    goal: () => tutStick() ? `撞木人樁打三下（${Math.min(3, tutD().dummy || 0)}/3）` : '打開行囊，把硬木棍選「裝備」', key: 'I 開行囊，點硬木棍選「裝備」；撞木人樁＝打一下',
    need: () => tutStick() && (tutD().dummy || 0) >= 3, gold: 4, tgt: () => tutStick() ? [[39, 33]] : [],
    praise: '「有點樣子了。」' },
  { id: 'wolf', who: 'xk_hunter', where: '獵戶木屋（村西）', t: '打狼', near: 1,
    ask: '「聽——林子邊那隻，昨天被我的夾子夾瘸了腿，又跑回來了。去收拾牠：按 Q 握緊兵器，撞上去就是打。血少了喝金創藥水。」',
    goal: () => '到村西北的林子邊打那隻狼', key: 'Q 握緊兵器；撞上去＝打一下；血少了 I 開行囊喝藥',
    need: () => !!tutD().wolf, gold: 6, tgt: () => { const w = tutWolfE(); return w && !w.dead ? [[w.x, w.y]] : []; },
    praise: '「好！瘸了腿也是狼，你沒慌，行。」' },
  { id: 'skin', who: 'xk_hunter', where: '獵戶木屋（村西）', t: '剝皮取肉', give: [['hunt_knife', 1]], near: 1, come: 1,
    ask: '「別浪費。這把獵刀給你，撞那具屍體剝皮取肉，趁熱剝，皮好、肉不腥。」',
    goal: () => '撞狼的屍體，剝皮取肉', key: '撞屍體（或站旁邊按 F）＝剝皮，等條跑完',
    need: () => !!tutD().skin, gold: 0, tgt: () => { const w = tutWolfE(); return w && w.dead ? [[w.x, w.y]] : []; },
    praise: '「手生，不過剝下來了。」' },
  { id: 'roast', who: 'xk_hunter', where: '獵戶木屋（村西）', t: '生火、烤肉', give: [['tinder', 1]], near: 1, come: 1,
    ask: '「生肉放不了一天就臭。屋後林子邊有塊空地，帶兩根柴過去，按 R 選「生火」，這火折子給你；火著了撞上去選「烹食」，把肉烤成乾糧。」',
    goal: () => tutFireNear() ? '撞營火選「烹食」，照方子烤一份烤肉乾糧' : `帶 2 根柴到空地按 R「生火」（柴 ${tutCnt('wood')}/2，北林撿或雜貨棚買）`,
    key: 'R 開露宿選單→生火；撞營火→烹食→烤肉乾糧', need: () => !!tutD().roast, gold: 4,
    tgt: () => { const f = tutFireNear(); return [f ? [f.x, f.y] : XK_FIRE]; },
    praise: '「烤得焦了點，能吃。一個人在外頭，火跟吃的會弄，就餓不死、凍不死。累了吧？回客店歇歇腳，大娘給你留了位子。」' },
  { id: 'rest', who: 'xk_innwife', where: '溪口客店', t: '歇腳', near: 1,
    ask: '「回來啦？累了就在店裡坐坐。在屋裡按 R 坐下歇一個時辰，力氣就回來了。晚上要睡，跟我借宿就行。」',
    goal: () => '在客店裡按 R 坐下歇一會兒', key: 'R 休息（屋裡是坐一個時辰；野外會開露宿選單）',
    need: () => !!tutD().rest, gold: 0, tgt: () => (ZN[K(P.x, P.y)] === BIDX.xk_inn ? [] : [[49, 42]]),
    praise: '「歇夠了？村長在找你，有話交代。」' },
  { id: 'chief', who: 'xk_chief', where: '老槐樹下', t: '村長的交代', come: 1,
    ask: '「要去灰窯鎮了？我囉嗦幾句。」',
    goal: () => '聽村長說灰窯鎮的事', key: '撞他說話', need: () => !!tutD().chief, gold: 10, tgt: () => [],
    praise: '「車軸該換好了，去車棚找車把式吧。」' },
  { id: 'board', who: 'xk_driver', where: '村東溪邊的車棚', t: '上車', ask: '「車軸換好了！上車吧，兩個時辰就到灰窯。」',
    goal: () => '去車棚找車把式，選「上車」往灰窯鎮', key: '撞車把式→「上車」', need: () => false, tgt: () => [] }
];
const tutCur = () => (S && S.tut && mapId() === 'xikou' ? TUT[S.tut.i] : null);
const tutFireNear = () => (S.fires || []).filter(f => fireState(f) === 'fire').sort((a, b) => mdist(a, P) - mdist(b, P))[0] || null;
function tutHerbs() { const out = []; for (const k in NODE_AT) if (NODE_AT[k].o === O.GN_ZX && canGather(+k)) out.push([k % MW, (k / MW) | 0]); return out.sort((a, b) => mdist({ x: a[0], y: a[1] }, P) - mdist({ x: b[0], y: b[1] }, P)).slice(0, 2); }

/* ---------- 開局、跳過 ---------- */
function tutStart() {
  newGame();
  P.gold = TUT_GOLD;
  for (const id of ['bread', 'pot_hp', 'blade_rust']) { const i = P.inv.findIndex(it => it.id === id); if (i >= 0) removeItem(i, P.inv[i].n); }   // 乾餅自己買、藥自己煉、兵器獵戶給
  S.log.length = 0;
  tutGo();
  log('你從西邊山裡出來，要到灰窯鎮討生活。昨晚在溪口村的小客店歇了一夜，等乘黃車。', 'sys');
  log(`身上只剩 ${P.gold} 兩。`, 'sys');
  save(); UI.refresh();
}
// 到溪口村客店、教學從第一步起：開新局與重走共用（村子照開局重擺：樹、藥草、木人樁、人）
function tutGo(re) {
  if (S.maps) delete S.maps.xikou;
  gotoMap('xikou', XK_ENTRY[0], XK_ENTRY[1]);
  S.tut = { i: 0, ph: 'go', did: {} }; if (re) S.tut.re = 1;
  const w = tutNpc('xk_innwife'); if (w) say(w, '醒啦？車把式在溪邊車棚等你，說有事找你幫忙。');
}
/* ---------- 重走教學（說明頁「開始」那一頁的鈕）：不洗存檔，同一個人搭順路的車回溪口村；錢不再給（S.tut.re） ---------- */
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
  if (typeof mountRiding === 'function' && mountRiding()) { mountArrive('hy'); log(`${S.mount.n}託人牽到灰窯驛站的拴馬樁拴著。`, 'sys'); }   // 馬不進村：回來的車就停那一站
  tutRide(); if (S.over || S.arrest) return false;
  log('你搭了順路的車回溪口村，想把村裡人教的那些再走一遍。', 'sys');
  tutGo(1); save(); UI.refresh();
  return true;
}
const retutOpt = () => (S.tut && mapId() === 'xikou' ? optHTML({ act: 'retut', label: '不走了，回灰窯鎮', extra: '坐車回灰窯驛站，教學收掉' })
  : optHTML({ act: 'retut', label: '回溪口村重走教學', extra: retutWhy() || '不動你的存檔，人和東西都照舊', dis: !!retutWhy() }));
HELP_ON.retut = function () { if (S.tut && mapId() === 'xikou') return tutBoard(1); retut(); };
{ const NG0 = newGame; newGame = function (o) { if (o && o.tut) return tutStart(); return NG0(); }; }
const tutWant = () => !window.ACT_FAST && !window.NO_TUT && S && P && !S.tut && !(S.flags && (S.flags.tutDone || S.flags.tutSkip)) && mapId() === 'wild' && S.t === 480 && !S.turn;
function tutOpen() {
  tutStart();
  openPanel({
    render() {
      return { title: '溪口村，天亮了', cls: 'wide', body: `<p class="gw-who">你是${esc(P.name)}，從西邊山裡出來，要到灰窯鎮討生活。昨晚在溪口村的小客店歇了一夜，等三天一班的乘黃車。</p>
<p class="gw-who">一早客店大娘來敲門：車軸斷了，車把式正在溪邊修車。身上只剩 ${P.gold} 兩、一把鎬、一身布衣。</p>
<p class="note">村裡的人會一件一件教你：走路說話、撿柴、買吃的、採藥煉藥、打鬥、剝皮烤肉、歇腳。左上角的「教學」框寫著現在該做什麼、按哪個鍵；頭上有黃色「！」的人在等你。</p>
<div class="opts">${optHTML({ act: 'close', label: '出門看看' })}${optHTML({ act: 'skip', label: '跳過教學，直接到灰窯鎮' })}</div>` };
    },
    on: { skip() { closePanel(); tutSkipAll(); } }
  });
}
// 開場面板就跳過：照原本的開局（灰窯鎮、60 兩、醒來面板）
function tutSkipAll() {
  newGame(); S.flags.tutSkip = 1; save(); UI.refresh(); UI.log(); helpPanel(true);
}
{ const hp0 = helpPanel; helpPanel = function (first) { if (first && tutWant()) return tutOpen(); return hp0(first); }; }

/* ---------- 上車：過場、到灰窯驛站（白天到） ---------- */
function tutBoard(skip) {
  if (S.over || S.arrest || mapId() !== 'xikou') return;
  headClose(); closePanel();
  if (skip && !S.tut.re) S.flags.tutSkip = 1;
  if (!skip) delete S.flags.tutSkip;   // 重走到底：跳過的那次補學全了
  const mins = tutRide();
  if (S.over) return;
  delete S.tut; S.flags.tutDone = 1;
  const c = COACH_STOPS.hy; gotoMap('wild', c.arr[0], c.arr[1]); delete S.maps.xikou;
  unstick();
  log(`車輪轆轆，搖了${mins > 180 ? '一夜' : '約兩個時辰'}，到了灰窯驛站。乘黃車往官道去了。`, 'sys');
  save(); UI.refresh();
  tutPanel('到了灰窯鎮', `車停在灰窯鎮南門外的驛站，候車牌旁邊。\n\n往北進南門就是鎮上：委託榜在鎮衙門口，客棧一晚 ${INN.rest} 兩。\n身上 ${P.gold} 兩。往後怎麼過，你自己拿主意。\n\n記不住的按 H 看說明。`, '下車');
}
// 坐車的過場與時間（溪口村⇄灰窯，約兩個時辰）：回坐了幾分鐘
function tutRide() {
  coachScene();
  let mins = 120; const h = (t) => Math.floor((t % 1440) / 60);
  if (h(S.t + mins) < 7 || h(S.t + mins) >= 18) { let t = S.t + mins; while (h(t) !== 8) t += 60 - (t % 60); mins = t - S.t; }   // 夜裡不趕路：車在路邊歇一夜，早上到
  P._away = 1; passTime(mins, { safe: 1, fat: 0 }); P._away = 0;
  return mins;
}
// 一段話的面板（村長的交代、到站）：一段一個 <p>
function tutPanel(title, text, btn) {
  openPanel({ render() { return { title, body: text.split(/\n\n+/).map(t => `<p class="gw-who">${esc(t).replace(/\n/g, '<br>')}</p>`).join('') + `<div class="opts">${optHTML({ act: 'close', label: btn })}</div>` }; } });
}
// 說到「上車」：做完教學是上車；還沒做完是「不學了，直接走」（按兩次確認）
Object.assign(HB, { xk_go: [HB.coach ? HB.coach[0] : 'ui_talk', '上車'] });
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || !S.tut || mapId() !== 'xikou' || e.def !== 'xk_driver' || e.st === 's') return o;
  const last = S.tut.i >= TUT.length - 1;
  o.splice(1, 0, { act: 'xk_go', label: last ? '上車（往灰窯鎮）' : '不學了，直接上車', extra: last ? '約兩個時辰' : '跳過剩下的教學' });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  const cur = tutCur(), mine = cur && e && e.def === cur.who && e.st !== 's' && !e.down;
  const say0 = mine ? tutTalk(e) : null;
  ip0(e, say0 || line); if (mine) tutDraw();   // 話一說完目標框就換（不等下一回合）
  if (TUT_CHIEF) { TUT_CHIEF = 0; headClose(); tutPanel(DEF.xk_chief.n + '的交代', tutChiefTxt() + '\n\n' + TUT.find(x => x.id === 'chief').praise, '記住了'); return; }
  if (!HEAD || HEAD.e !== e || !HEAD.on || !S.tut || e.def !== 'xk_driver') return;
  HEAD.on.xk_go = function () {
    if (S.tut.i >= TUT.length - 1) return tutBoard(0);
    if (!this.sure) { this.sure = 1; this.line = '「真不學了？路上出了事我可不管。」（再按一次「不學了，直接上車」就走）'; return; }
    tutBoard(1);
  };
}; }

/* ---------- 說話：交代、補東西、交差 ---------- */
function tutGive(st) { const got = []; for (const [id, n] of st.give || []) if (tutCnt(id) < n && !(id === 'xk_stick' && tutStick())) { addItem(id, n - tutCnt(id)); got.push(ITEMS[id].n); } if (got.length) log(`拿到了${got.join('、')}。`, 'good'); }
// 跟這一步的人說話：回傳他說的那句（null＝照平常）
function tutTalk(e) {
  const T = S.tut, st = TUT[T.i];
  if (st.id === 'board') return st.ask + '（選「上車」）';
  if (st.id === 'chief') { tutChief(e); TUT_CHIEF = 1; return st.ask; }
  let line = '';
  if (T.ph === 'go') { T.ph = 'do'; line = st.ask; tutAsked(st); }
  else if (T.ph === 'do' && !st.need()) { line = st.ask; tutGive(st); return line; }   // 再問一次：重說一遍，用掉的補給你
  if (T.ph === 'do' && st.need()) T.ph = st.back ? 'back' : 'do';
  if (T.ph === 'back') { line = (line ? line + '\n' : '') + tutFinish(e); return line; }
  return line;
}
function tutAsked(st) {
  tutGive(st);
  if (st.id === 'wolf') tutWolfSpawn();
  log(`教學 ${S.tut.i + 1}/${TUT.length}・${st.t}：${st.goal()}`, 'sys');
}
// 做完這一步：交東西、給錢、誇一句；下一步的人就在旁邊，直接交代
function tutFinish(e) {
  const T = S.tut, st = TUT[T.i];
  if (st.take) takeItems(st.take[0], st.take[1]);
  const g = T.re ? 0 : st.gold || 0; P.gold += g;   // 重走不再給錢（開局的盤纏只給一次）
  log(`教學 ${T.i + 1}/${TUT.length} 做完了：${st.t}${g ? `。拿到 ${g} 兩` : ''}。`, 'good');
  T.i++; T.ph = 'go';
  let line = (T.re ? st.praise.replace('這幾兩拿著，不白使喚你。', '這回不給工錢了，你也不缺這幾兩。') : st.praise) || '';   // 重走不給錢，話也別說給
  const nx = TUT[T.i], who = nx && tutNpc(nx.who);
  if (nx && nx.lead) line += '\n' + nx.lead;
  if (nx && who && (nx.who === st.who || nx.near) && mdist(who, P) <= 4) { T.ph = 'do'; line += '\n' + nx.ask; tutAsked(nx); if (e !== who) say(who, nx.ask); }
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

/* ---------- 每次畫面更新：做到了沒、那隻狼還在不在 ---------- */
function tutTick() {
  const st = tutCur(); if (!st || S.over) return;
  const T = S.tut;
  // 教學的那個人（和借宿的大娘）不去睡：夜裡也找得到人，不會卡到天亮
  for (const id of [st.who, 'xk_innwife']) { const w = tutNpc(id); if (w) { if (w.st === 's') w.st = 'n'; w.awake = S.t + 120; } }
  // 這一步的人走到你身邊（或本來就在旁邊）：直接交代
  if (T.ph === 'go' && (st.near || st.come) && st.id !== 'chief') { const e = tutNpc(st.who); if (e && e.st === 'n' && mdist(e, P) <= 2) { T.ph = 'do'; say(e, st.ask); log(`${DEF[st.who].n}：${st.ask}`, 'npc'); tutAsked(st); } }
  if (st.id === 'wolf' && T.ph === 'do' && !T.did.wolf) { const w = tutWolfE(); if (!w || (w.dead && !w.cp)) tutWolfSpawn(); }
  if (st.id === 'skin' && !T.did.skin) { const w = tutWolfE(); if (!w || !isCorpse(w)) { T.i--; T.ph = 'do'; T.did.wolf = 0; tutWolfSpawn(); log('狼的屍體沒了。獵戶說林子邊又來了一隻。', 'sys'); } }
  if (T.ph !== 'do' || !st.need()) return;
  if (st.back) { T.ph = 'back'; log(`做到了。回去找${DEF[st.who].n}。`, 'sys'); return; }
  const e = tutNpc(st.who), line = tutFinish(e).replace(/\n/g, '');
  if (e && mdist(e, P) <= 8) say(e, line);
  log(`${DEF[st.who].n}${e && mdist(e, P) <= 8 ? '' : '遠遠喊'}：${line}`, 'npc');
}
function tutWolfSpawn() {
  const T = S.tut, old = tutWolfE(); if (old && !old.dead) return;
  let at = XK_WOLF; for (let r = 0; r < 4 && (!passable(at[0], at[1]) || entAt(at[0], at[1])); r++) at = [XK_WOLF[0] + r, XK_WOLF[1] + 1];
  const e = spawnFoe('wolf', at[0], at[1]); e.hp = e.mhp = 12; e.tutWolf = 1; T.wolf = e.id;
}
KILL_HOOKS.push((e) => { if (e.tutWolf && S.tut) S.tut.did.wolf = 1; });
SKIN_HOOKS.push(() => { if (S.tut) S.tut.did.skin = 1; });
{ const u0 = useItem; useItem = function (idx) { const it = P.inv[idx], id = it && it.id, n0 = id ? tutCnt(id) : 0; const r = u0(idx); if (S.tut && id && ITEMS[id].t === 'food' && tutCnt(id) < n0) { S.tut.did.eat = 1; UI.refresh(); } return r; }; }
{ const cm0 = craftMake; craftMake = function (c) { const r = cm0(c); if (r && S.tut && c) { if (c.sk === 'yao') S.tut.did.brew = 1; if (c.sk === 'peng') S.tut.did.roast = 1; UI.refresh(); } return r; }; }
// 村裡按 R：屋裡直接坐下歇一個時辰（不開露宿選單）
{ const r0 = rest; rest = function (sit) {
  if (mapId() === 'xikou' && !sit && BIN[K(P.x, P.y)] >= 0) sit = 1;
  const t0 = S.t, r = r0(sit); if (S.tut && sit && S.t > t0) { S.tut.did.rest = 1; UI.refresh(); } return r;
}; }
// 木人樁：撞一下打一下（要拿著兵器）
Object.assign(ODEF[O.XK_DUMMY], {
  use(x, y) {
    if (!P.eq || !P.eq.main) return log('空著手打樁？先打開行囊（I）把兵器裝上。', 'bad');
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
  const T = S.tut, n = DEF[st.who].n, who = tutNpc(st.who), sleep = who && who.st === 's';
  const goal = T.ph === 'go' ? (T.i === 0 ? st.go : st.come && !sleep ? `${n}正朝你走過來，等他一下，或迎上去撞他說話。` : `去找${n}說話（${st.where}）。`) : T.ph === 'back' ? `做到了，回去找${n}。` : st.goal();
  const key = T.ph === 'do' ? st.key : T.i === 0 && T.ph === 'go' ? st.goKey : st.come && T.ph === 'go' ? '空白鍵等一回合；撞上他就是說話' : trkOn('tut') ? '跟著黃箭頭走；撞上他就是說話' : '撞上他就是說話（右邊「眼下」打勾才有箭頭）';
  box.innerHTML = `<div class="th"><span>教學 ${T.i + 1}/${TUT.length}・${esc(st.t)}</span><small>${esc(n)}</small></div><div class="tg">${hl(goal)}${sleep && T.ph !== 'do' ? '（他睡了，天亮再找他）' : ''}</div><div class="tk">${esc(key)}</div>`;
  box.hidden = false;
}
// 現在要標的：人（頭上「！」）或格子（跳動的箭頭）
function tutTargets() {
  const st = tutCur(); if (!st) return { e: null, at: [] };
  const T = S.tut, e = tutNpc(st.who);
  if (T.ph !== 'do' || (st.id === 'food' && !tutCnt('bread') && !T.did.eat)) return { e: e || null, at: [] };
  return { e: null, at: st.tgt() };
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
MAPS.xikou.fx = tutFx;
{ const dm0 = drawMini; drawMini = function () {
  dm0(); if (!S || !S.tut || mapId() !== 'xikou' || !trkOn('tut')) return;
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
