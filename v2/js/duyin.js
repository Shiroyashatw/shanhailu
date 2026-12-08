'use strict';
/* V2-DA 渡陰關的城鎮系統：渡陰關獨有的東西與接線。委託、好感、節慶、人事的「跟著鎮走」在 quest.js、favor.js、fest.js、npcs.js。
 * 入關查稅（東門的兵攔在路中間、選項出在他頭上；規則照 black.js gateCheckP、law.js 盤查）、私鹽道（老葛那裡打聽後，南邊崖腳的亂石讓出一條小徑通後巷）、
 * 鬼市（後巷 20:00–05:00；岔口黑攤成交兩次後才開；只收不賣、洗貨，照 black.js DARK、WASH；每晚一成突查，巷尾矮牆可以翻）、
 * 募兵處門口的委託榜、難民婦人「丈夫的軍牌」、關樓捐輸、六個有名字的位子接人事。
 * 舊版：js/black.js:263–270（關稅）、581（後巷）、black_data.js（鬼市、突查）、season_data.js rit_guanqian、npc_data.js。物件編號 230–234。
 * 存檔：S.dy { yanlu 知道私鹽道, rn 哪一夜突查過了, q 渡陰關的榜貼過了 }，缺了就補。 */
Object.assign(O, { SALTPATH: 230, GLANT: 231, GMAT: 232, GDOOR: 233, LOWWALL: 234 });
(function () {
  const d = (id, n, b, t) => { ODEF[id] = { n, b: !!b, s: false, l: 0, t: t || '' }; };
  d(O.SALTPATH, '亂石小徑', 0, '崖腳的亂石被人搬開，踩出一條窄窄的小徑。石頭上有鹽漬的白印子。');
  d(O.GLANT, '暗紅燈籠', 1, '竹竿上一盞糊了紅紙的燈籠，光壓得很低，只照得到腳邊。');
  d(O.GMAT, '鬼市的席子', 1, '一張草蓆，上面擺著來路不明的貨：鹽包、藥瓶、一捆皮子。');
  d(O.GDOOR, '後巷的門', 1); d(O.LOWWALL, '矮牆', 1);
})();
const dyS = () => S.dy || (S.dy = { yanlu: 0, rn: -1, q: 0 });

/* ---------- 後巷的佈置（map_guandao.js 的渡陰關：關倉南牆 y56 到崖 y60 之間三排，x13–35） ---------- */
const ALLEY = [13, 57, 35, 59];
const inAlley = (x, y) => mapId() === 'guandao' && x >= ALLEY[0] && x <= ALLEY[2] && y >= ALLEY[1] && y <= ALLEY[3];
const GDOORS = { 16: ['骰坊', '門裡傳出擲骰子的聲音，門卻閂得死死的。有人隔著門說：「生面孔，改天。」'], 19: ['鬥坑', '門板下滲出一股血腥味。門後有人在吼，聽不清是人還是狗。門從裡面閂著。'],
  22: ['黑水的門', ''], 26: ['寄魂鋪', '門上釘著一張黃紙，紙上的字被雨打糊了。敲了半天，裡面沒人應。'], 29: ['暗診', '門縫裡透出藥味和燒過的鐵味。一個聲音說：「不看急症以外的。今天也不看急症。」'] };
const SALT_PATH = [[33, 60], [33, 61], [34, 61], [35, 61], [36, 61], [37, 61]];   // 崖腳的亂石；不知道時是崖
const LOWWALL_AT = [[12, 57], [12, 58], [12, 59]];   // 巷尾的矮牆：翻得過去
const GM_OBJ = [[16, 58, O.GMAT], [20, 58, O.GMAT], [24, 58, O.GMAT], [13, 59, O.GLANT], [25, 59, O.GLANT], [18, 57, O.GLANT], [31, 57, O.GLANT]];   // 鬼市開時才擺；席子鋪在巷子中間那排（貼崖那排會被崖擋住）
{ const b0 = MAPS.guandao.build;
  MAPS.guandao.build = function () {
    b0();
    for (const x in GDOORS) { OB[K(+x, 60)] = O.GDOOR; OVAR[K(+x, 60)] = +x === 22 ? 1 : 0; }
    for (const [x, y] of LOWWALL_AT) OB[K(x, y)] = O.LOWWALL;
    for (let y = 60; y <= 62; y++) for (let x = 38; x <= 40; x++) OB[K(x, y)] = 0;   // 小徑出口那幾格清空
    DY_KEY = ''; if (S) dyMapSync();
  };
}
// 地圖陣列照存檔補：私鹽道開不開、鬼市的燈與席子（突查的兵還在時留著：人跑了、攤子來不及收）、榜上的貼單（每格畫面叫：接在 fest.js festSync 後面）
let DY_KEY = '';
function dyMapSync() {
  if (!S || CUR_MAP !== 'guandao') return;
  const open = gmOpen() || S.ents.some(e => e.def === 'dy_raid1'), key = (dyS().yanlu ? 'y' : 'n') + (open ? 'o' : 'c');
  if (key === DY_KEY && GM_OBJ.every(([x, y, o]) => (OB[K(x, y)] === o) === open)) return;
  DY_KEY = key;
  for (const [x, y] of SALT_PATH) OB[K(x, y)] = dyS().yanlu ? O.SALTPATH : O.CLIFF;
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].gm) LIGHTS.splice(i, 1);
  for (const [x, y, o] of GM_OBJ) {
    const k = K(x, y);
    if (open) { if (!OB[k]) { OB[k] = o; OVAR[k] = (x + y) % 3; } if (o === O.GLANT && OB[k] === o) LIGHTS.push({ x, y, r: 2.4, o, gm: 1 }); }
    else if (OB[k] === o) { OB[k] = 0; delete OVAR[k]; }
  }
  questMark();
}
{ const fs0 = festSync; festSync = function () { fs0(); dyMapSync(); }; }

/* ---------- 鬼市（舊版 houxiang 的鬼市：黑水牙郎，20:00–05:00，只收不賣） ---------- */
SHOPS.gui_dy = { n: '鬼市', buys: 'all', fence: 1, dark: 1, prices: SHL_DATA.PRICES.duyin, stock: [] };
SHOP_CASH.gui_dy = 500;   // shortcut: 舊版鬼市沒有本錢上限，照暗買主的做法給一個數
const GM_LOOK = { head: 'hood', hair: '#222', skin: 2, body: 'robe', cloth: '#1e2a2e', trim: '#3a5a5e' };
Object.assign(DEF, {
  gs_ya: { id: 'gs_ya', n: '黑水牙郎', role: '鬼市・黑水盟', job: 'trader', temper: 'quiet', lvl: 5, fence: 1, shop: 'gui_dy', wash: 1, look: GM_LOOK, pos: [22, 58], sched: [[0, 22, 58, 0]],
    lines: ['「看貨不問價，問價不問來路。」', '「官兵查得緊，手腳快點。」', '「這條巷子，白天沒人記得。」'] },
  gs_k1: { id: 'gs_k1', n: '看貨的', role: '看貨的', job: 'drifter', temper: 'timid', lvl: 2, look: { head: 'hat', hair: '#3a3028', skin: 1, body: 'tunic', cloth: '#4a4038', hat: '#5a4a38', pants: '#2a2622' }, pos: [16, 57], sched: [[0, 16, 57, 0]],
    lines: ['「……別看我，看貨。」', '「這鹽是好鹽，比關市便宜一半。」'] },
  gs_k2: { id: 'gs_k2', n: '看貨的', role: '看貨的', job: 'soldier', temper: 'quiet', lvl: 3, look: { head: 'short', hair: '#2a2622', skin: 3, body: 'tunic', cloth: '#3e4654', pants: '#2a2622' }, pos: [24, 57], sched: [[0, 24, 57, 0]],
    lines: ['「我不在這裡。你也沒看見我。」', '「軍牌？收的。價錢看成色。」'] },
  // 突查的守關兵（巷口進來，紅「！」找人）
  dy_raid1: { id: 'dy_raid1', n: '守關兵', role: '突查的守關兵', job: 'soldier', temper: 'alert', lvl: 9, per: 6, guard: 1, brave: 1, look: { head: 'helmet', hair: '#333', body: 'armor', cloth: '#3e4654', skin: 0 }, pos: [33, 55], sched: [[0, 33, 55, 2], [12, 33, 55, 2]],
    lines: ['「後巷的，全都站住！」'] },
  dy_raid2: { id: 'dy_raid2', n: '守關兵', role: '突查的守關兵', job: 'soldier', temper: 'hot', lvl: 9, per: 6, guard: 1, brave: 1, look: { head: 'helmet', hair: '#333', body: 'armor', cloth: '#4a4a3a', skin: 2 }, pos: [34, 56], sched: [[0, 34, 56, 2], [12, 34, 56, 2]],
    lines: ['「誰也別想跑！」'] }
});
for (const id of ['gs_ya', 'gs_k1', 'gs_k2', 'dy_raid1', 'dy_raid2']) AFF_GIFT[id] = GIFT_JOB[DEF[id].job];
const nightOf = (t) => Math.floor((t - 1200) / 1440);   // 20:00 起算的第幾夜
// 這一夜突查的時刻（一成；21:00–03:00 的整點）；世界種子擲，讀檔一樣
const raidAt = (n) => (wr('dy:raid', n, 0) < 0.1 ? n * 1440 + 1200 + 60 + Math.floor(wr('dy:raid', n, 1) * 7) * 60 : null);
const gmOpen = () => !!(S.black && S.black.intro) && SHL_TIME.inHours(DARK.hours, S.t) && dyS().rn !== nightOf(S.t);
// 每一步（MAPS.guandao.tick）：鬼市的人、突查、渡陰關的榜第一次貼
function dyTick() {
  const D = dyS();
  if (!D.q) { D.q = 1; genQuests('duyin'); }
  const n = nightOf(S.t), ra = raidAt(n);
  if (ra !== null && D.rn !== n && SHL_TIME.inHours(DARK.hours, S.t) && S.t >= ra) raidStart(n, S.t - ra < 30);
  const want = gmOpen();
  for (const id of ['gs_ya', 'gs_k1', 'gs_k2']) {
    const e = S.ents.find(x => x.def === id);
    if (want && !e) { const m = mkNpc(DEF[id]); placeNear(m, DEF[id].pos[0], DEF[id].pos[1]); S.ents.push(m); }
    else if (e && (!want && !(PANEL && PANEL.e === e)) && (!e._gone || S.t >= e._gone)) S.ents.splice(S.ents.indexOf(e), 1);
  }
  for (const e of S.ents.slice()) if ((e.def === 'dy_raid1' || e.def === 'dy_raid2') && S.t > e._until && !e._law) S.ents.splice(S.ents.indexOf(e), 1);
}
MAPS.guandao.tick = dyTick;
// 突查：守關兵從巷口進來；牙郎與看貨的一哄而散。人在後巷就被堵：差役照盤查的規則上前搜身（law.js guardMode 看 insp）
function raidStart(n, live) {
  dyS().rn = n;
  for (const e of S.ents) if (['gs_ya', 'gs_k1', 'gs_k2'].includes(e.def) && !e.dead) { e.st = 'f'; e.anger = 30; e._gone = S.t + 16; UI.emote(e, e.def === 'gs_ya' ? '「官兵！散！」' : '！'); }
  if (!live) return;
  const inA = inAlley(P.x, P.y);
  for (const id of ['dy_raid1', 'dy_raid2']) {
    const g = mkNpc(DEF[id]); placeNear(g, DEF[id].pos[0], DEF[id].pos[1]); g._until = S.t + 90; S.ents.push(g);
    if (inA) { g._call = [P.x, P.y]; g._callT = S.t + 60; } UI.emote(g, DEF[id].lines[0].slice(1, -1));
  }
  if (inA) { lawSt().insp = S.t; UI.stopAuto(); log('巷口亮起火把——守關兵來突查了！被堵到就要搜身；巷尾的矮牆翻得過去。', 'bad'); }
  else if (inTown(P.x, P.y)) log('南邊後巷一陣騷動，守關兵在突查鬼市。', 'sys');
}

/* ---------- 物件：後巷的門、矮牆、私鹽道、募兵榜 ---------- */
Object.assign(ODEF[O.GDOOR], {
  use(x) {
    const g = GDOORS[x] || ['門', '門閂著。'];
    if (x !== 22) return UI.info(g[0], g[1]);
    UI.info('不掛招牌的門', gmOpen() ? '門開著一條縫。牙郎就站在門口，生意找他談。' : S.black && S.black.intro ? '門關著。黑水的人入夜才出來，二十點到五點。' : '一扇不掛招牌的門，門縫裡一股霉味。敲了也沒人應。');
  },
  hint(k, x) { return { how: '撞上去', act: x === 22 ? '看門' : '敲門', t: '', st: x === 22 ? '' : '鎖著', off: false }; }
});
Object.assign(ODEF[O.LOWWALL], {
  use(x, y) {
    const to = P.x > x ? x - 1 : x + 1;
    if (!passable(to, y) || entAt(to, y)) return log('牆那頭有東西擋著，翻不過去。');
    actRing(20, '翻牆', () => { passTime(20, { safe: 1 }); if (S.over || S.arrest) return; P.x = to; P.y = y; P._path = null; unstick(); log('你攀上矮牆，翻了過去。', 'good'); UI.refresh(); });
  },
  hint() { return { how: '撞上去', act: '翻牆', t: '20 分鐘', st: '', off: false }; }
});
Object.assign(ODEF[O.DBOARD], {
  use() { boardPanel(); },
  hint() { return { how: '撞上去', act: '看委託', t: '', st: boardOpen() ? '' : SHL_DATA.TIME_STR.closedTag.replace('{time}', hhmm(Q_HOURS[0])) + '，只能看榜', off: false }; }
});
ODEF[O.DBOARD].n = '委託榜';

/* ---------- 入關查稅：東門的兵攔在路中間（black.js blackTick 擲中時叫） ---------- */
Object.assign(HB, { tx_accept: ['bag', '受查'], tx_talk: ['ui_talk', '說情'], tx_bribe: ['ui_coin', '塞錢'], tx_flee: ['a_retreat', '拋貨跑'], tx_fight: ['a_attack', '動手'] });
const TX_SAY = { accept: '「打開。……這些，充公。」', talk: '「……哼。這回算了，走吧。」', bribe: '「（收下）看什麼看，過去。」', flee: '「站住！」', fight: '「拿下！」' };
function contraValue() { const qx = cargo().qx; return P.inv.reduce((a, it) => a + (it.st || (qx && CONTRA.includes(it.id)) ? itemValue(it) * it.n : 0), 0); }
function taxStop(g) {
  if (mapId() !== 'guandao') return false;
  const sp = [[P.x - 1, P.y], [P.x, P.y - 1], [P.x, P.y + 1]].find(([x, y]) => passable(x, y, g) && !entAt(x, y));
  if (sp) { g.x = sp[0]; g.y = sp[1]; g._path = null; }   // 兵橫身站到路中間
  UI.stopAuto(); g._lost = S.t + 6; g._call = [P.x, P.y]; g._callT = S.t + 60; g.fx = P.x < g.x ? -1 : 1;   // 頭上紅「！」；走開了他才照盤查追上來
  const s = lawSt(); s.mode = 'check'; s.gate = 1;
  log(`${eName(g)}橫身擋在路中間：「站住！過關的擔子，打開看看。」`, 'npc');
  taxHead(g); return true;
}
function taxHead(g) {
  headOpen({ kind: 'ent', e: g, sub: 0, line: '「鹽鐵過了十六件、帶著來路不明的貨，都得查。」',
    rows() {
      return [meetOpts('check').map(([act, label, extra, cls, dis]) => {
        if (/%/.test(extra || '')) HB['tx_' + act][1] = HB['tx_' + act][1].split(' ')[0] + ' ' + extra.split('・').pop();   // 成數寫在按鈕上
        return { act: 'tx_' + act, label, extra, cls, dis };
      })];
    },
    on: Object.fromEntries(['accept', 'talk', 'bribe', 'flee', 'fight'].map(a => ['tx_' + a, function () {
      headClose(); g._lost = 0; g._call = null; const v = contraValue();
      lawChoose(a, g);
      const took = v - contraValue();   // 充公的貨（拋貨逃走的算丟在路上）
      if (took > 0 && a !== 'flee' && typeof townShift === 'function') townShift('T', Math.round(took));   // 充公的貨進關上的財庫（V2-DC）
      say(g, a === 'flee' || a === 'fight' || !took ? TX_SAY[a] : TX_SAY.accept);
    }]))
  });
}

/* ---------- 人：老葛的私鹽道、難民婦人的軍牌、關樓捐輸、鬼市洗貨（接在 panel_talk.js 的頭上按鈕） ---------- */
Object.assign(HB, { yanlu: ['ui_rumor', '門路'], tag: ['dogtag', '軍牌'], dgive: ['ui_coin', '捐輸'] });
const yanluFree = () => FV_ORDER.indexOf(favorTier('duyin')) >= FV_ORDER.indexOf('known');   // 熟面以上他自己說
const refugeeQ = () => S.quests.find(q => q.id === 'b_refugee');
{ const to0 = talkOpts;
  talkOpts = function (e, sub, atk) {
    const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's') return o;
    const d = DEF[e.def], add = [], i = o.findIndex(x => x.act === 'gift' || x.act === 'crime');
    if (d.wash) add.push({ act: 'wash', label: '洗貨', extra: `洗掉記號・貨值三成・${WASH.days} 天後取`, cls: 'crime' });
    if (e.def === 'np_ge' && !dyS().yanlu) add.push({ act: 'yanlu', label: '打聽私鹽道', extra: yanluFree() ? '熟面孔，老葛肯說・半個時辰' : `請酒 ${RM.cost} 兩・半個時辰`, dis: !yanluFree() && P.gold < RM.cost });
    const q = e.def === 'np_refugee' && refugeeQ();
    if (q && q.status === 'open') add.push({ act: 'tag', label: '問她的難處', extra: '丈夫的軍牌' });
    else if (q && q.status === 'active') add.push({ act: 'tag', label: '交還軍牌', extra: countItem('dogtag') ? `賞 ${questReward(q)} 兩` : '身上沒有軍牌（逃兵身上會有）', dis: !countItem('dogtag') });
    if (e.def === 'np_ding') { const f = fvToday(fvState('duyin')); add.push({ act: 'dgive', label: '捐輸', extra: `10 兩・${townName('duyin')}好感${f.don < FV.DONATE.dayCap ? ' +1' : '（今天到頂了）'}`, dis: P.gold < 10 }); }
    o.splice(i < 0 ? o.length : i, 0, ...add); return o;
  };
}
const DY_ON = {
  yanlu(e) {
    const free = yanluFree(); if (!free && P.gold < RM.cost) { this.line = '「酒錢都沒有，還想聽故事？」'; return; }
    actRing(30, '打聽', () => {
      passTime(30, { safe: 1 }); if (S.over) return; if (!free) { P.gold -= RM.cost; S.cash.dy_inn = shopCash('dy_inn') + RM.cost; }
      dyS().yanlu = 1; DY_KEY = ''; dyMapSync(); gainProf('tan', 6);
      const t = '「……關倉後頭那條巷子，最東頭崖腳那堆亂石是空的。搬開兩塊走得過人，一路通到東門外南邊的坡下。鹽驢都從那兒進，不經東門。」';
      log(`${eName(e)}壓低聲音${free ? '' : `（你請了一輪酒，${RM.cost} 兩）`}：${t}`, 'good'); say(e, t);
    });
  },
  tag(e) {
    const q = refugeeQ(); if (!q) return;
    if (q.status === 'open') { questTake(q, true); this.line = '「我男人跟著遠征軍出了關，三年了沒有信。要是哪天撿到他的軍牌……求你帶回來給我。」'; }
    else if (questReady(q)) { questClaim(q, true); UI.emote(e, '♥'); this.line = '「……是他的。是他的字。」她把軍牌貼在心口，半天沒說話。'; }
  },
  dgive(e) {
    if (P.gold < 10) { this.line = '「心意到了就好。」'; return; }
    P.gold -= 10; const f = fvState('duyin'), v0 = f.v; favorDonate(10); if (typeof townShift === 'function') townShift('T', 10);   // 錢進關上的財庫（舊版 DONATE.at dy_tower）
    this.line = f.v > v0 ? '「十兩，記上了。關上的弟兄會記得。」' : '「今天捐得夠多了，關上記著呢。」'; log(`你在關樓捐了 10 兩。`, 'good');
  }
};
{ const ip0 = interactPanel;
  interactPanel = function (e, line) {
    ip0(e, line);
    if (HEAD && HEAD.e === e && HEAD.on) for (const k in DY_ON) HEAD.on[k] = function () { DY_ON[k].call(this, e); };
  };
}

/* ---------- 人事：渡陰關六個有名字的位子（npcs.js） ---------- */
for (const id of ['np_jia', 'np_ge', 'np_kushen', 'np_ding', 'np_yan', 'np_han']) seatAdd(DEF[id], 'duyin');

/* ---------- 畫（接在 art_road.js 的 buildRoadSprites 後面；換季一起重畫） ---------- */
function buildDuyinSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#4a3322', '#6e4a33', '#8a6145', '#a87a54'], stone = ['#4a4c56', '#62646e', '#80828c', '#a0a2aa'];
  // 亂石小徑：碎石讓出一條踩實的窄道，幾塊墊腳的扁石，石上有鹽漬
  defObj(O.SALTPATH, 16, 16, 1, 1, (g) => {
    R(g, 'rgba(30,26,34,.35)', 0, 0, 3, 16); R(g, 'rgba(30,26,34,.35)', 13, 0, 3, 16);
    for (const [x, y, w] of [[1, 1, 4], [10, 2, 5], [0, 9, 3], [13, 11, 3]]) { R(g, OUT, x, y, w, 3); R(g, stone[1], x, y, w, 2); R(g, stone[2], x, y, w - 1, 1); }
    for (const [x, y] of [[5, 3], [8, 8], [5, 12]]) { R(g, OUT, x - 1, y - 1, 6, 4); R(g, '#8a8578', x, y, 4, 2); R(g, '#a8a294', x, y, 3, 1); R(g, '#e8e4dc', x + 1, y + 1, 2, 1); }
  });
  // 暗紅燈籠：竹竿上一盞糊紅紙的燈籠，光壓得很暗
  defObj(O.GLANT, 16, 30, 3, 2, (g, v, f) => {
    shadow(g, 5, 28, 6); R(g, '#3a2a1e', 7, 3, 2, 26); R(g, '#5a4430', 7, 3, 1, 26); R(g, '#3a2a1e', 8, 2, 4 - v, 1);
    const x = 10 - v + f, c = ['#4a1414', '#7a1e1c', '#a8302a'];
    [1, 2, 3, 3, 3, 2, 1].forEach((hw, i) => { R(g, OUT, x - hw - 1, 5 + i, hw * 2 + 3, 1); R(g, i < 1 || i > 5 ? c[0] : c[1], x - hw, 5 + i, hw * 2 + 1, 1); });
    R(g, c[2], x - 1, 7, 2, 3); R(g, f ? '#ffb070' : '#e8904a', x, 8, 1, 2); R(g, '#2a1a10', x - 1, 4, 3, 1); R(g, '#2a1a10', x, 12, 1, 3);
  });
  // 鬼市的席子：草蓆上擺鹽包、藥瓶、一捆皮子
  defObj(O.GMAT, 16, 16, 3, 1, (g, v) => {
    R(g, OUT, 0, 5, 16, 11); R(g, '#8a7448', 1, 6, 14, 9); for (let y = 7; y < 15; y += 2) R(g, '#6e5a36', 1, y, 14, 1); R(g, '#a89060', 1, 6, 14, 1);
    if (v === 0) { R(g, OUT, 2, 2, 7, 9); R(g, '#d8d2c4', 3, 3, 5, 7); R(g, '#f0ece4', 3, 3, 4, 2); R(g, '#8a7a5a', 4, 3, 3, 1); R(g, OUT, 10, 5, 5, 6); R(g, '#d8d2c4', 11, 6, 3, 4); }   // 鹽包
    else if (v === 1) { for (const [x, c] of [[2, '#6a8a5a'], [6, '#8a3a3a'], [10, '#5a5a8a']]) { R(g, OUT, x, 4, 4, 8); R(g, c, x + 1, 5, 2, 6); R(g, '#e8e4dc', x + 1, 5, 1, 2); R(g, '#3a2a1e', x + 1, 3, 2, 2); } }   // 藥瓶
    else { R(g, OUT, 2, 4, 12, 8); R(g, '#7a5a3a', 3, 5, 10, 6); R(g, '#9a7a54', 3, 5, 10, 2); R(g, '#3a2a1e', 6, 4, 1, 8); R(g, '#3a2a1e', 10, 4, 1, 8); R(g, OUT, 11, 1, 4, 4); R(g, '#b8a888', 12, 2, 2, 2); }   // 一捆皮子、一塊軍牌
  });
  // 後巷的門：鑿進崖裡的一扇門。0 閂死、掛鎖；1 黑水的門：不掛招牌，門縫透一線暗光
  defObj(O.GDOOR, 16, 28, 2, 2, (g, v, f) => {
    if (OBJSPR[O.CLIFF]) g.drawImage(OBJSPR[O.CLIFF].v[0][0], 0, 0);
    R(g, OUT, 2, 9, 12, 19); R(g, '#1a1410', 3, 10, 10, 18);
    R(g, wood[0], 3, 11, 10, 17); for (let x = 4; x < 13; x += 3) R(g, wood[1], x, 11, 2, 17); R(g, wood[2], 4, 11, 1, 17);
    R(g, '#2a2a30', 3, 14, 10, 1); R(g, '#2a2a30', 3, 23, 10, 1);
    if (v === 0) { R(g, OUT, 10, 17, 3, 4); R(g, '#8a8a92', 10, 17, 2, 3); R(g, '#c8c8d0', 10, 17, 1, 1); R(g, '#5a5a62', 12, 15, 1, 3); }   // 掛鎖
    else { R(g, f ? 'rgba(255,150,90,.85)' : 'rgba(220,110,70,.7)', 8, 12, 1, 15); R(g, '#2a4448', 5, 15, 3, 3); R(g, '#4a7a80', 6, 16, 1, 1); }   // 門縫的光、黑水的小記號
  });
  // 矮牆：夯土牆只到胸口，牆頭塌了一角，牆面有踩過的腳窩
  defObj(O.LOWWALL, 16, 20, 2, 1, (g, v) => {
    shadow(g, 0, 18, 16); R(g, OUT, 0, 6 + v, 16, 13 - v); R(g, '#8a6a48', 1, 7 + v, 14, 11 - v); R(g, '#a8845a', 1, 7 + v, 14, 2); R(g, '#6e5236', 1, 14, 14, 1);
    if (v) R(g, OUT, 11, 6, 5, 3); else { R(g, OUT, 10, 5, 6, 2); R(g, '#a8845a', 11, 5, 4, 1); }
    for (const [x, y] of [[4, 11], [8, 15], [12, 12]]) R(g, '#5a4028', x, y, 2, 1);
  });
  // 委託榜（募兵處門口）：0 空的、1 貼著委託單、2 有沒看過的（頂上一面小黃旗）
  defObj(O.DBOARD, 16, 30, 3, 1, (g, v) => {
    shadow(g, 1, 28, 14);
    for (const x of [2, 12]) { R(g, OUT, x, 12, 3, 17); R(g, wood[2], x + 1, 13, 1, 15); }
    R(g, OUT, 0, 4, 16, 13); R(g, wood[2], 1, 5, 14, 11); R(g, wood[3], 1, 5, 14, 1); R(g, '#a8482a', 1, 5, 14, 1);
    if (!v) { for (const [x, y] of [[3, 8], [9, 7], [6, 12], [12, 11]]) R(g, '#3a2618', x, y, 1, 1); R(g, '#d8ccb0', 3, 7, 2, 2); R(g, '#d8ccb0', 11, 11, 2, 1); }
    else for (const [x, y, w, h] of [[2, 7, 5, 6], [8, 7, 5, 4], [9, 12, 4, 3]]) { R(g, OUT, x - 1, y - 1, w + 2, h + 2); R(g, '#e8dcc0', x, y, w, h); R(g, '#a89a80', x + 1, y + 2, w - 2, 1); R(g, '#a89a80', x + 1, y + h - 2, w - 3, 1); R(g, '#a8482a', x + (w >> 1), y - 1, 1, 1); }
    if (v === 2) { R(g, OUT, 13, 0, 1, 6); R(g, OUT, 14, 0, 2, 4); R(g, '#f2c94d', 14, 1, 2, 2); }
  });
  if (SEASON === 3) for (const id of [O.GLANT, O.LOWWALL, O.DBOARD]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildDuyinSprites(); }; }
for (const [id, c] of [[O.SALTPATH, '#8a8578'], [O.GDOOR, '#2a1c14'], [O.LOWWALL, '#8a6a48'], [O.GLANT, '#a8302a'], [O.GMAT, '#8a7448']]) ODEF[id].mini = c;
