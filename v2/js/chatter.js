'use strict';
/* V2-RC 路人泡泡：玩家走動或站著時，附近（6 格內、看得到、在畫面上）的人偶爾自己說一句，兩個站得近的人偶爾一搭一唱。
 * 句子：他們原本的閒談（DEF.lines／warm），再加看情境的——天氣、時辰、節慶與獸潮、紅霧、時疫、鎮上的動靜（stir.js）、對你的態度（好感、通緝、惡名、拿著兵器、背著麻布袋）。
 * 只冒泡泡（act.js say 的 chat），不寫日誌；上門、事件、戰鬥喊話的 say() 一出來，閒聊的泡泡全收掉讓路（act.js say）。
 * 節流：同時最多 CH.MAX 個；兩句之間至少 CH.GAP 毫秒，而且要走過 CH.STEPS 步或站著不動 CH.STILL 毫秒；同一個人說完隔 CH.ONE 毫秒。
 * 同一句不撞：畫面上還在的泡泡、CH.SAME 毫秒內冒過的，別人不再說（chBusy）。
 * 亂數用自己的一條（不動規則的亂數，固定種子的測試照舊）；測試可以設 window.CHAT_RNG、window.CHAT_OFF。 */
const CH = { R: 6, MAX: 2, GAP: 3500, STEPS: 3, STILL: 8000, ONE: 40000, P: 0.5, DUO: 0.3, REPLY: 1700, SAME: 10000 };
let chSeed = (Date.now() % 2147483646) + 1;
const chR = () => (window.CHAT_RNG ? window.CHAT_RNG() : (chSeed = (chSeed * 48271) % 2147483647) / 2147483647);
const chPick = (a) => a[Math.floor(chR() * a.length)];
const chFill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
const chQuote = (s) => (/^[「（]/.test(s) ? s : `「${s}」`);

const CHAT = {
  rain: ['這雨下得，貨都要潮了。', '雨天路滑，走慢點。', '屋簷底下躲一躲吧。', '又下了，柴都燒不旺。'],
  snow: ['雪又積起來了，門口得掃。', '手都凍僵了。', '這雪下得，山路怕是封了。'],
  fog: ['霧這麼大，對面走來是人是鬼都看不清。', '起霧了，別往鎮外走。'],
  cold: ['這天冷得骨頭疼。', '（搓著手呵氣）', '窯口邊上暖和些，去那兒站站。'],
  hot: ['熱死人了，井水都是溫的。', '這日頭曬得人發昏。', '（拿袖子搧風）'],
  dawn: ['一早就這麼多人。', '（打著呵欠）早啊。', '雞都還沒叫完呢。'],
  open: ['開門囉——', '卸門板了，今天生意要好啊。', '貨擺好了，來看看。'],
  dusk: ['天要黑了，早點回去。', '晚飯該下鍋了。', '（抬頭看了看天色）'],
  close: ['收攤了收攤了。', '今天就到這兒吧。', '最後一位，買完要關門了。'],
  night: ['這麼晚還在外頭晃？', '夜裡別往鎮外走。', '（提著燈匆匆走過）', '打更的怎麼還沒來。'],
  plague: ['咳……離我遠點。', '藥鋪門口排了好長的隊。', '把嘴摀上，別吸了病氣。', '又抬出去一個……'],
  stir: {
    refugee: ['南門那些逃難的，怪可憐的。', '逃難的人越來越多了。'], theft: ['天星分號遭了賊，你聽說沒？', '門戶看緊點，這陣子手腳不乾淨的多。'],
    med: ['藥鋪缺藥，病了只能硬撐。'], brawl: ['客棧那邊有人打起來了！'], quack: ['那個賣藥的老頭，我看是騙子。'],
    boar: ['野豬闖進市集了！快躲開！'], famine: ['米價又漲了，這日子怎麼過。', '糧缸見底了。'], corpse: ['亂葬崗那邊不乾淨……夜裡別去。'],
    fire: ['昨晚走水，嚇死人了。', '燒得只剩樑了，唉。'], typhoon: ['颶風要來了，屋頂快壓上石頭。'], frost: ['寒流過後，好幾個人凍傷了手腳。'],
    road: ['颶風把路沖斷了，貨進不來。'], lockdown: ['紅霧潮戒嚴，西邊不給走了。'], arms: ['鐵鋪趕軍械，日夜都在打。']
  },
  warm: ['{name}，又見面了！', '喲，{name}，今天氣色不錯。', '{name}，有空來坐坐。', '是{name}啊，路上小心。'],
  nod: ['（朝你點點頭）', '是你啊。', '來啦。'],
  wanted: ['（別過頭去）……就是他，告示上那個。', '別看他，快走。', '（把孩子拉到身後）', '差役呢？差役在哪兒？'],
  bad: ['（皺眉）就是這人，名聲壞得很。', '離他遠點。', '（往旁邊讓了讓）'],
  armed: ['刀子收一收，這是鎮上。', '（盯著你手上的傢伙）……', '拿著兵器在街上晃，差役看見要問的。'],
  sack: ['那麻布袋……怎麼鼓鼓的？', '（盯著你背上的袋子）', '袋子裡裝的是什麼，沉成那樣。']
};
// 一搭一唱：[情境, A 說, B 回, 誰說（行當、或 A 的 id、或 'A的id>B的id'；可省）, 只在哪（大區 id 或圖 id；可省）]
// 「只在哪」跟某張圖同名時只算那張圖（kunlun 既是圖也是大區：寫 'kunlun' 只在崑崙營說）。
// 情境另有 rv_<各區的事 id>（revt.js，進行中）。沒寫「只在哪」的 any 是西山的家常，外區與各家據點裡不說。
const CHAT_DUO = [
  ['any', '今天生意怎樣？', '馬馬虎虎，餓不死。'],
  ['any', '聽說官道上又出事了。', '別瞎說，讓差役聽見。'],
  ['any', '你家那口子好些沒？', '好多了，多虧藥鋪的白大夫。'],
  ['any', '窯裡今年出的貨怎麼樣？', '還行，就是柴越來越貴。'],
  ['rain', '這雨什麼時候停？', '看這雲，今晚都別想。'],
  ['cold', '冷不冷？', '廢話，鼻涕都要結冰了。'],
  ['night', '還不回去？', '就走，就走。'],
  ['tide', '柵欄補好了嗎？', '補了，誰知道擋不擋得住。'],
  ['plague', '你咳了？', '沒、沒有，嗆到而已。'],
  ['fest', '{fest}你去不去？', '去！一年就這一回。'],
  ['wanted', '那人就是告示上的……', '噓！別讓他聽見。']
];

/* ---------- 現在是什麼情境 ---------- */
function chatCtx() {
  const c = {}, h = hour(), wx = outdoors() ? TM.weatherHere(S.t) : 'clear', ssn = SHL_TIME.seasonOf(S.t);
  if (wx === 'rain' || wx === 'downpour') c.rain = 1; else if (wx === 'snow' || wx === 'blizzard') c.snow = 1; else if (wx === 'fog' || wx === 'heavyfog') c.fog = 1;
  if (ssn === 3 || (typeof wxIs === 'function' && wxIs('cold', 'strike'))) c.cold = 1;
  else if ((ssn === 1 && h >= 11 && h < 16) || (typeof wxIs === 'function' && wxIs('drought', 'strike'))) c.hot = 1;
  if (h >= 5 && h < 8) c.dawn = 1; else if (h >= 17 && h < 19) c.dusk = 1; else if (h >= 21 || h < 4) c.night = 1;
  if (typeof tideOn === 'function' && tideOn()) c.tide = 1;
  const f = typeof festOf === 'function' && festOf(S.t); if (f) c.fest = f;
  if (typeof evtNow === 'function' && evtNow() && evtNow().key === 'plague') c.plague = 1;
  if (typeof mistPhase === 'function' && mistPhase()) c.mist = mistPhase();
  c.stir = S.stir ? S.stir.ev.map(v => v.id).filter(id => CHAT.stir[id]) : [];
  return Object.assign(c, lnCtx());   // 季節、天氣前後、大事、節的前後、對你（lines.js）
}
// 這個人看情境會說的話、挑一句（V2-ZE：七層情境、職業、性子、要角、小孩、不重複都在 lines.js；交談 talkLine 用同一套）
function chatLines(e, c) { return lnLines(e, c).map(x => x.s); }
const CH_SEEN = [];   // [泡泡的字, 何時]
const chBusy = (q) => SAYS.some(x => x.text === q) || CH_SEEN.some(([s, t]) => s === q && performance.now() - t < CH.SAME);
function chSay(e, q) { CH_SEEN.push([q, performance.now()]); if (CH_SEEN.length > 20) CH_SEEN.shift(); say(e, q, { chat: 1 }); }
let CH_H = [];   // 最近兩句泡泡各是情境話還是平常話（全鎮一條，lines.js lnWant）
function chatLine(e, c) {
  const free = (s) => !chBusy(chQuote(s));
  const ctx = lnLines(e, c).filter(x => x.s.length <= LN.MAX && free(x.s)), idle = lnKid(e) ? [] : lnIdle(e).filter(s => s.length <= 30 && free(s));   // 長篇的身世話留給交談；小孩只說小孩的話
  const w = ctx.length && (P.wanted || P.karma <= -30) ? 'ctx' : lnWant(CH_H, ctx.length, idle.length, chR);
  const x = w === 'ctx' ? lnPickW(ctx, chR) : null, s = x ? x.s : w === 'idle' ? chPick(idle) : null;
  if (s) { lnSaid(e, x || { raw: s }); CH_H = [w, CH_H[0]]; }
  return s && chQuote(s);
}

// 一搭一唱：照情境的先後（對你 → 大事 → 節慶賽事 → 天氣 → 季節 → 時辰，同 lines.js），挑最前面那個有對子的情境；三成用一般的
const CH_DUO_ORD = ['wanted', 'hurt', 'sick', 'gear', 'rank', 'tide', 'tidePre', 'plague', 'mist', 'ev_', 'fz', 'fest', 'festPre', 'festPost',
  'rain', 'snow', 'fog', 'wind', 'cold', 'hot', 'spring', 'summer', 'autumn', 'winter', 'dawn', 'night'];
function chatDuo(a, c, b) {
  const on = (c.fz || []).filter(f => f.st === 'on'), v = { fest: (c.fest && c.fest.name) || (on[0] && on[0].n) || c.festPre || c.festPost || '' };
  const has = (k) => (k === 'wanted' ? P.wanted : k === 'fest' ? c.fest || on.length : c[k] && (!Array.isArray(c[k]) || c[k].length));
  const ks = CH_DUO_ORD.flatMap(k => (k === 'fz' ? on.map(f => f.id) : k === 'ev_' ? (c.evt ? ['ev_' + c.evt[0]] : []).concat(c.rv && c.rv[1] === 'on' ? ['rv_' + c.rv[0]] : []) : has(k) ? [k] : []));
  const tr = lnTrade(DEF[a.def]), rg = typeof lnRg === 'function' ? lnRg() : '', pair = b ? a.def + '>' + b.def : '', fit = (k) => CHAT_DUO.filter(([q, , , t, w]) => q === k && (!t || t === tr || t === a.def || t === pair) && (t === pair || !(lnMute(a) || (b && lnMute(b)))) && (w ? w === mapId() || (w === rg && !(MAPS[w] && w !== mapId())) : k !== 'any' || !rg || (rg === FAR.HUB && !(typeof sflHere === 'function' && sflHere())))).map(([, l1, l2]) => [chQuote(chFill(l1, v)), chQuote(chFill(l2, v))]).filter(D => !chBusy(D[0]) && !chBusy(D[1]));
  const top = ks.map(fit).find(L => L.length), L = top && chR() < 0.7 ? top : fit('any');
  return L.length ? chPick(L) : null;
}

/* ---------- 誰能說：附近、看得到、在畫面上、不在你正下方（泡泡會蓋住你） ---------- */
const CH_LAST = new WeakMap();
function chatOk(e, now) {
  if (e.k !== 'npc' || e.dead || e.down || e.follow || e.st === 's' || e.st === 'f' || isHostile(e) || (isKid(e) && (P.wanted || P.karma <= -30))) return false;   // 小孩有小孩的話（lines.js）；兇名在外時不出聲
  if (now - (CH_LAST.get(e) || -1e9) < CH.ONE || (HEAD && HEAD.e === e)) return false;
  const dx = e.x - P.x, dy = e.y - P.y; if (Math.abs(dx) + Math.abs(dy) > CH.R || (Math.abs(dx) <= 1 && dy > 0 && dy <= 2)) return false;
  const [sx, sy, ts] = scrOf(e.x, e.y); if (sx < 40 || sy < 60 || sx + ts > app.clientWidth - 40 || sy + ts > app.clientHeight - 140) return false;
  return los(e.x, e.y, P.x, P.y);
}
let CH_T = -1e9, CH_STEP = 0;
function chatTick(now) {
  if (window.CHAT_OFF || !S || S.over || S.arrest || PANEL || HEAD || ACT) return;
  if (SAYS.some(s => !s.chat)) return;   // 事件、上門、戰鬥的話優先
  if (SAYS.filter(s => s.chat).length >= CH.MAX || now - CH_T < CH.GAP) return;
  if (CH_STEP < CH.STEPS && now - CH_T < CH.STILL) return;
  if (chR() > CH.P) return;
  const cand = S.ents.filter(e => chatOk(e, now)); if (!cand.length) return;
  const c = chatCtx(), W = whmPair(cand), a = W ? W[0] : chPick(cand), b = W ? W[1] : !isKid(a) && cand.find(x => x !== a && !isKid(x) && mdist(x, a) <= 2);
  CH_T = now; CH_STEP = 0; CH_LAST.set(a, now);
  const D = b && (W || chR() < CH.DUO) && chatDuo(a, c, b);
  if (D) {   // 一搭一唱
    const [l1, l2] = D;
    CH_LAST.set(b, now); chSay(a, l1);
    const reply = () => { if (!SAYS.some(s => !s.chat) && !HEAD && !PANEL && !b.dead && mdist(b, P) <= CH.R + 2) chSay(b, l2); };
    if (window.ACT_FAST) reply(); else setTimeout(reply, CH.REPLY);
    return [a, b];
  }
  const t = chatLine(a, c); if (t) chSay(a, t);
  return [a];
}
// 每一步記一步；真實時間每秒看一次（站著不動時也會有人說話）
{ const TP0 = tickPlayer; tickPlayer = function (o) { TP0(o); CH_STEP++; }; }
setInterval(() => chatTick(performance.now()), 1000);
