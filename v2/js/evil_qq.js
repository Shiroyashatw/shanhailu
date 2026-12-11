'use strict';
/* V2-FB 窮奇寨（斷路幫）：岔口往赤石廢礦的路障、斷路幫窩、門路（黑攤攤主）、投名狀、差事（守卡、劫道、劫鏢、探巡邏、銷贓、收刀）、喚獸哨、叛寨。
 * 數字照舊版 js/evil_qq_data.js 的 D.QQ 與 js/evil_data.js 的 qiongqi；框架在 evil.js，畫在 art_evil.js。
 * 存檔 S.qq（讀檔補預設）：paid 繳過買路錢那天、lift 拒馬掀起到幾點、raze 路障被端到哪天、fight 正在打的據點、shift 守卡、amb 埋伏、whistle、stall 賣給黑攤幾次。 */

const QQ = {
  FEE: 3, FEE_HI: 5, FLAG_B: 50,   // 買路錢 3 兩，匪勢 ≥50 收 5 兩（舊版 FLAG_B、FLAG_FEE）
  GATE: { n: [4, 6], mins: 240, extort: 6, quota: 12, base: 20, share: 0.5, rep: [1, 2, 3], freeRep: 0.5, power: 0.5, favor: -1 },
  // 過路的（舊版 who）：w 權重、purse 身上的錢、armed 帶傢伙的機率
  WHO: [['herb', 30, [4, 12], 0.1], ['merchant', 25, [10, 30], 0.3], ['salt', 15, [6, 20], 0.5], ['refugee', 15, [0, 4], 0], ['escort', 10, [15, 40], 1], ['patrol', 5, [0, 0], 1]],
  ROB_POWER: 1, FENCE: { n: 3, keep: 0.2 }, ARMS: { n: 2, mult: 1.1 }, ESCORT: { goods: [3, 4] }, SCOUT: { hours: [8, 18], silver: 10 },
  WHISTLE: { p: 0.3, every: 3 }, RAZE: { days: 5, favor: 2, power: -3 }, GRUDGE: 10, AMB_MINS: 60, DETOUR: 20
};
// 地圖上的位置（灰窯原）：拒馬在礦場小路 x72（再往東是野徑岔口的採集點，不佔）；守卡棚在拒馬東北；窩在南邊小路（x97）西側
const QQB = { bar: [[72, 61], [72, 62]], up: [72, 60], down: [72, 63], shed: [75, 58], flag: [74, 58], fire: [75, 60], post: [73, 62], from: [84, 62], to: [65, 62], stop: [74, 62], mats: [[74, 59], [77, 59]] };
const QQD = { rect: [89, 67, 96, 77], gate: [89, 71], out: [88, 71], in: [90, 71], hut: [92, 69], flag: [95, 68], loot: [90, 69], rack: [90, 68], pot: [93, 73], mats: [[91, 75], [94, 75], [95, 75]] };
const QQ_AMBS = [[60, 55], [44, 55]], QQ_WATCHAT = [81, 49];

function qqS() {
  const d = { paid: 0, lift: 0, raze: 0, fight: {}, shift: null, amb: null, whistle: -9, stall: 0 };
  if (!S.qq) S.qq = d; else for (const k in d) if (S.qq[k] === undefined) S.qq[k] = d[k];
  return S.qq;
}
const qqFee = () => (twS().reg.B >= QQ.FLAG_B ? QQ.FEE_HI : QQ.FEE);
const qqToll = () => (hasSk('shuo_25') ? Math.ceil(qqFee() / 2) : qqFee());   // 你過路要付的：說服 25 好說話減半（qqFee 是寨裡定的價，你收別人的照它）
const qqCrew = () => twS().reg.crew >= 1;
const qqBlockOn = () => qqCrew() && !(qqS().raze >= day()) && !qqS().fight.block;   // 路障有人守
const qqDenOn = () => qqCrew() && !qqS().fight.den;

/* ---------- 東西與人 ---------- */
ITEMS.qq_flag = { n: '寨旗', t: 'goods', v: 1, w: 0, ic: 'qq_flag', desc: '一小面髒紅的布旗，畫著一隻獨眼。插在腰上，道上的人就知道你是窮奇寨的人；官差也知道。' };
FOE.qq_hunter = Object.assign({}, FOE.assassin, { name: '寨裡的追兵', law: undefined, ic: 'bandit' });   // 舊版：照黑水殺手
FOE.qq_tou = Object.assign({}, FOE.bandit, { name: '斷路幫頭目', hp: Math.round(FOE.bandit.hp * 1.3), base: 'bandit' });
FOE.qq_biao = Object.assign({}, FOE.bandit, { name: '鏢師', base: 'bandit_x' });   // 舊版 escort_guard：照劫匪；base 另取，不算清匪委託
FOE_SPR.qq_hunter = FOE_SPR.bandit; FOE_SPR.qq_tou = Object.assign({}, FOE_SPR.bandit, { cloth: '#5a3a2a' }); FOE_SPR.qq_biao = { head: 'short', hair: '#2a2622', skin: 2, body: 'armor', cloth: '#5f5040', pants: '#3a3430' };
const QQ_SAY = { tou: ['「過路的，買路錢。」', '「看什麼看。」', '「今天路上清淨。」'], lou: ['「頭兒說了算。」', '「……」', '「酒呢？誰把酒喝了？」'], boss: ['「有事說事。」', '「窮奇寨的規矩：貨留一半，命留全部。」'] };
Object.assign(DEF, {
  qq_tou: { id: 'qq_tou', n: '獨眼刁', role: '守卡頭目', job: 'soldier', temper: 'alert', lvl: 4, brave: 1, fence: 1, qq: 'block', foe: 'qq_tou', look: QQ_LOOK.tou, pos: [73, 60], bed: [74, 59], sleep: [22, 5], sched: [[0, 73, 60, 0]], lines: QQ_SAY.tou },
  qq_l1: { id: 'qq_l1', n: '麻六', role: '守卡的嘍囉', job: 'soldier', temper: 'frank', lvl: 3, brave: 1, fence: 1, qq: 'block', foe: 'bandit', look: QQ_LOOK.lou, pos: [76, 61], sched: [[5, 76, 61, 1], [20, 76, 59, 0]], lines: QQ_SAY.lou },
  qq_l2: { id: 'qq_l2', n: '狗剩', role: '守卡的嘍囉', job: 'soldier', temper: 'timid', lvl: 3, brave: 1, fence: 1, qq: 'block', foe: 'bandit', look: QQ_LOOK.lou, pos: [77, 59], bed: [77, 59], sleep: [21, 6], sched: [[6, 74, 61, 2]], lines: QQ_SAY.lou },
  qq_boss: { id: 'qq_boss', n: '窮奇當家・屠三', role: '斷路幫當家', job: 'soldier', temper: 'alert', lvl: 6, brave: 1, fence: 1, qq: 'den', foe: 'qq_tou', look: QQ_LOOK.boss, pos: [92, 70], sched: [[0, 92, 70, 0]], lines: QQ_SAY.boss },
  qq_l3: { id: 'qq_l3', n: '黑皮', role: '窩裡的嘍囉', job: 'soldier', temper: 'frank', lvl: 3, brave: 1, fence: 1, qq: 'den', foe: 'bandit', look: QQ_LOOK.lou, pos: [91, 71], bed: [91, 75], sleep: [23, 6], sched: [[6, 91, 71, 1], [18, 92, 74, 0]], lines: QQ_SAY.lou },
  qq_l4: { id: 'qq_l4', n: '老鼠', role: '窩裡的嘍囉', job: 'soldier', temper: 'timid', lvl: 3, brave: 1, fence: 1, qq: 'den', foe: 'bandit', look: QQ_LOOK.lou, pos: [91, 70], bed: [94, 75], sleep: [23, 6], sched: [[6, 90, 70, 1], [18, 94, 73, 0]], lines: QQ_SAY.lou },
  qq_amb: { id: 'qq_amb', n: '跟來的嘍囉', role: '嘍囉', job: 'soldier', temper: 'frank', lvl: 3, brave: 1, fence: 1, look: QQ_LOOK.lou, pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['「來了來了。」', '「蹲低點。」'] }
});
const QQ_WHO_N = { herb: ['藥農', QQ_LOOK.herb, '「這幾株藥是要賣錢給娃看病的……」'], merchant: ['行商', LOOK.trader, '「這、這是東家的貨……」'], salt: ['挑鹽的', QQ_LOOK.salt, '「一擔鹽，賺不了幾個錢。」'],
  refugee: ['逃荒的', QQ_LOOK.poor, '「行行好，身上真的沒錢了……」'], escort: ['走鏢的', LOOK.guard, '「哪條道上的？報個字號。」'], patrol: ['巡路的官兵', QQ_LOOK.patrol, '「幹什麼的？讓開。」'] };
for (const [k] of QQ.WHO) DEF['qq_p_' + k] = { id: 'qq_p_' + k, n: QQ_WHO_N[k][0], role: '過路的', job: k === 'patrol' ? 'soldier' : 'trader', temper: k === 'escort' || k === 'patrol' ? 'alert' : 'timid', lvl: k === 'escort' || k === 'patrol' ? 4 : 2,
  brave: k === 'escort' || k === 'patrol' ? 1 : 0, look: QQ_WHO_N[k][1], pos: [0, 0], sched: [[0, 0, 0, 0]], lines: [QQ_WHO_N[k][2]] };
const qqNpc = (e) => e && e.k === 'npc' && DEF[e.def] && DEF[e.def].qq;

/* ---------- 擺上地圖（buildWorld 的 stallPlace 之後、採集點之前） ---------- */
{ const SP0 = stallPlace; stallPlace = function () {
  SP0(); if (mapId() !== 'wild') return;
  const put = (x, y, o, v) => { OB[K(x, y)] = o; if (v === undefined) delete OVAR[K(x, y)]; else OVAR[K(x, y)] = v; };
  for (let y = 57; y <= 64; y++) for (let x = 63; x <= 77; x++) if (GR[K(x, y)] !== G.PATH) OB[K(x, y)] = 0;   // 路障一帶清乾淨
  for (let x = 66; x <= 72; x++) put(x, 59, O.QQ_SLOPE, x % 3); for (let x = 63; x <= 72; x++) put(x, 60, O.QQ_SLOPE, (x + 1) % 3);   // 北坡
  for (let x = 68; x <= 77; x++) put(x, 63, O.QQ_SLOPE, (x + 2) % 3);   // 南坡（西邊留礦場小路往南那兩格）
  put(...QQB.shed, O.QQ_SHED); put(QQB.shed[0] + 1, QQB.shed[1], O.WIDE); put(...QQB.flag, O.QQ_FLAG, 0); put(...QQB.fire, O.QQ_FIRE, 1);
  for (const m of QQB.mats) put(...m, O.QQ_MAT);
  const [x0, y0, x1, y1] = QQD.rect;   // 窩：外圍刺叢（朝小路那面是木柵），西邊一叢是藏著的口
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, x === x0 || x === x1 || y === y0 || y === y1 ? (x === x1 ? O.PALISADE : O.QQ_THICK) : 0, x === x1 ? y % 2 : (x + y) % 3);
  put(...QQD.gate, O.QQ_HBUSH); put(QQD.out[0], QQD.out[1], 0);
  const [hx, hy] = QQD.hut; for (let dy = -1; dy <= 0; dy++) for (let dx = -1; dx <= 1; dx++) put(hx + dx, hy + dy, O.QQ_HUTW); put(hx, hy, O.QQ_HUT);
  put(...QQD.flag, O.QQ_FLAG, 0); put(...QQD.loot, O.QQ_LOOT); put(...QQD.rack, O.QQ_RACK); put(...QQD.pot, O.QQ_POT, 1); put(95, 69, O.BARREL);
  for (const m of QQD.mats) put(...m, O.QQ_MAT);
  for (const a of QQ_AMBS) put(...a, O.QQ_AMB); put(...QQ_WATCHAT, O.QQ_WATCH);
}; }

/* ---------- 拒馬、旗、火、人（npcSync 每格叫） ---------- */
let QQ_OB = null, QQ_KEY = '';
function qqBarWant() {
  const s = qqS(); if (!qqBlockOn()) return 'down';
  const g = qqGuard(), near = mdist(P, { x: QQB.bar[0][0], y: 61 }) <= 3;
  return s.lift > S.t || (near && qqFree() && !s.shift) || !g ? 'up' : 'shut';   // 守卡時拒馬關著，過路的放行才掀
}
function qqBarSync() {
  if (!S || CUR_MAP !== 'wild') return;
  let w = qqBarWant(); const occ = QQB.bar.some(([x, y]) => entAt(x, y) || (P.x === x && P.y === y));
  if (w === 'shut' && occ) w = 'up';
  const night = isNight(), crew = qqCrew(), key = [w, night, crew, qqDenOn(), OB === QQ_OB].join();
  if (key === QQ_KEY) return; QQ_KEY = key; QQ_OB = OB;
  const set = (x, y, o) => { const k = K(x, y); if (OB[k] !== o) { OB[k] = o; if (typeof miniPaint === 'function') miniPaint(k); } };
  for (const [x, y] of QQB.bar) set(x, y, w === 'shut' ? O.QQ_BAR : 0);
  set(...QQB.up, w === 'up' ? O.QQ_BARUP : O.QQ_SLOPE); set(...QQB.down, w === 'down' ? O.QQ_BARDOWN : O.QQ_SLOPE);
  OVAR[K(...QQB.flag)] = crew && !(qqS().raze >= day()) ? 0 : 1; OVAR[K(...QQD.flag)] = crew ? 0 : 1;
  const litB = night && qqBlockOn(), litD = night && qqDenOn();
  OVAR[K(...QQB.fire)] = litB ? 0 : 1; OVAR[K(...QQD.pot)] = litD ? 0 : 1;
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].qq) LIGHTS.splice(i, 1);
  if (litB) LIGHTS.push({ x: QQB.fire[0], y: QQB.fire[1], r: 4.5, o: O.QQ_FIRE, qq: 1 });
  if (litD) LIGHTS.push({ x: QQD.pot[0], y: QQD.pot[1], r: 4, o: O.QQ_POT, qq: 1 });
}
function qqSync() {
  if (!S || S.over || CUR_MAP !== 'wild') return;
  const want = { block: qqBlockOn(), den: qqDenOn() };
  for (const id of ['qq_tou', 'qq_l1', 'qq_l2', 'qq_boss', 'qq_l3', 'qq_l4']) {
    const d = DEF[id], e = S.ents.find(x => x.def === id), on = want[d.qq];
    if (on && !e) { const m = mkNpc(d); m.id = id; const a = anchorOf(d, hour()); placeNear(m, a[1], a[2]); S.ents.push(m); }
    else if (!on && e && !e.dead && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  }
  const s = qqS();   // 過路的走遠了、埋伏散了：收掉
  for (const e of S.ents.slice()) {
    if (e.qqp && !e.dead && !(HEAD && HEAD.e === e) && (e.qqGone || (e.st === 'f' && mdist(e, P) > 14))) S.ents.splice(S.ents.indexOf(e), 1);
    else if (e.qqa && !(s.amb && s.amb.until > S.t)) S.ents.splice(S.ents.indexOf(e), 1);
  }
  if (s.amb && s.amb.until <= S.t) s.amb = null;
  qqFightCheck(); qqBarSync();
}
{ const NS0 = npcSync; npcSync = function () { NS0(); qqSync(); }; }
{ const PA0 = passable; passable = function (x, y, e) {
  if (e && inb(x, y) && OB[K(x, y)] === O.QQ_HBUSH && (qqNpc(e) || e.qqa)) return true;   // 寨裡的人鑽得過藏著的口
  return PA0(x, y, e);
}; }
// 寨裡的人照作息走；離得太遠（剛擺上、被打散）直接站到該在的地方
{ const NT0 = npcTurn; npcTurn = function (e) {
  if ((e.qqp || e.qqa) && e.st !== 'h' && e.st !== 'f') return;
  if (qqNpc(e) && e.st !== 'h' && e.st !== 'f') { const d = DEF[e.def], h = hour(), b = d.sleep && inHours(h, d.sleep) ? [0, ...(d.bed || d.pos)] : anchorOf(d, h); if (mdist(e, { x: b[1], y: b[2] }) > 14) placeNear(e, b[1], b[2]); }
  return NT0(e);
}; }

/* ---------- 路障：守卡的攔人 ---------- */
const qqGuard = () => S.ents.filter(e => qqNpc(e) && DEF[e.def].qq === 'block' && !e.dead && e.st !== 's' && e.k === 'npc').sort((a, b) => (a.def === 'qq_tou' ? 0 : 1) - (b.def === 'qq_tou' ? 0 : 1))[0];   // 頭目醒著就是他攔
const qqFree = () => { const s = qqS(); return s.paid === day() || evIn() === 'qq'; };   // 繳過今天的買路錢、自己人
let QQ_STOPPED = false;
function qqStopCheck() {
  if (!onWild() || !qqBlockOn()) return;
  const g = qqGuard(); if (!g) return;
  const d = mdist(g, P); if (d > 7) QQ_STOPPED = false;
  if (QQ_STOPPED || qqFree() || d > 3 || !los(g.x, g.y, P.x, P.y) || HEAD || PANEL || ACT || qqS().shift) return;
  QQ_STOPPED = true; UI.stopAuto(); markOn(g, 'warn', 4000);
  log(`${eName(g)}橫刀攔在路口：「過路的，買路錢 ${qqFee()} 兩。」`, 'npc'); qqTollHead(g);
}
Object.assign(HB, { qqpay: ['ui_coin', '給錢'], qqround: ['a_retreat', '繞路'], qqboss: ['ui_talk', '找當家'], qqshift: ['w_saber', '上工'], qqwhistle: ['wolf', '喚獸哨'],
  qqjoin: ['scroll', '入夥'], qqoath: ['ui_coin', '交投名狀'], qqoathm: ['parcel', '交貨'], qqjob: ['ui_quest', '差事'], qqdone: ['ui_quest', '交差'], qqhand: ['parcel', '交貨'],
  qqrank: ['ui_rep', '升階'], qqquit: ['a_retreat', '叛寨'], qqpayoff: ['ui_coin', '了結'], qqask: ['ui_rumor', '門路'],
  qqtoll: ['ui_coin', '照章收'], qqext: ['w_axe', '加價'], qqrob: ['o_dagger', '搶'], qqlet: ['a_retreat', '放行'], qqshout: ['w_axe', '喊話'], qqhit: ['a_attack', '動手'] });
const qqSpotP = () => clamp(0.4 - 0.01 * profLv('qing'), 0.1, 0.4);   // 繞路、盯梢被看見的機率（第二版自訂）
function qqTollHead(g) {
  if (mdist(g, P) > 1) { const sp = DIRS.map(([dx, dy]) => [P.x + dx, P.y + dy]).filter(([x, y]) => passable(x, y, g) && !entAt(x, y)).sort((a, b) => mdist({ x: a[0], y: a[1] }, g) - mdist({ x: b[0], y: b[1] }, g))[0]; if (sp) { g.x = sp[0]; g.y = sp[1]; g._path = null; } }   // 頭目跨上前擋在你面前
  g.fx = P.x < g.x ? -1 : 1;
  const s = qqS(), fee = qqToll(), knows = !!evS().known.qq && !evIn();
  headOpen({ kind: 'ent', e: g, atk: 0, line: qqFree() ? '「走吧。」' : `「路是窮奇寨的。買路錢 ${qqFee()} 兩，給了就掀拒馬。」`,
    rows() {
      if (qqFree()) return [[{ act: 'talk', label: '交談' }]];
      const r = [{ act: 'qqpay', label: `給買路錢 ${fee} 兩`, extra: fee < qqFee() ? `好說話：講下來一半・今天之內再過不用給` : '今天之內再過不用給', dis: P.gold < fee },
        { act: 'qqround', label: '繞路', extra: `從坡上鑽過去・${QQ.DETOUR} 分・被看見 ${Math.round(qqSpotP() * 100)}%` },
        { act: 'attack', label: this.atk ? '確定要硬闖？再按一次' : '硬闖', extra: '跟守卡的動手', cls: 'danger' }];
      if (knows) r.push({ act: 'qqboss', label: '找當家', extra: '黑攤的人引薦的' });
      return [r];
    },
    on: {
      talk() { this.line = pick(DEF[g.def].lines); },
      qqpay() { if (P.gold < fee) return; P.gold -= fee; s.paid = day(); s.lift = S.t + 30; headClose(); say(g, '「掀拒馬！」'); log(`你給了 ${fee} 兩買路錢。拒馬掀開了。`); qqBarSync(); UI.refresh(); },
      qqround() { qqDetour(g); },
      attack() { if (!this.atk) { this.atk = 1; return; } headClose(); playerAttack(g); endTurn(); },
      qqboss() { s.paid = day(); s.lift = S.t + 30; headClose(); say(g, '「黑攤那邊的？……當家的在南邊小路西側的刺叢裡，從西邊撥開那叢鑽進去。」'); log('守卡的放你過去，還說了窩在哪：南邊小路西側的刺叢，從西邊鑽進去。', 'crime'); qqBarSync(); }
    } });
}
function qqDetour(g) {
  const east = P.x > QQB.bar[0][0];
  actRing(QQ.DETOUR, '繞路', () => {
    passTime(QQ.DETOUR, { safe: 1 });
    if (rnd() < qqSpotP()) { markOn(g, 'warn', 4000); say(g, '「想從坡上繞？回來！」'); log(`${eName(g)}看見你在坡上鑽：「想繞過去？回來！」`, 'bad'); return qqTollHead(g); }
    const [x, y] = east ? [QQB.bar[0][0] - 2, 62] : [QQB.bar[0][0] + 2, 62]; placeNear(P, x, y); P._path = null;
    log('你從坡上的刺叢裡鑽了過去，沒人看見。', 'good'); UI.refresh();
  });
}
// placeNear 給玩家用：找附近一格空地
{ const PN0 = placeNear; placeNear = function (e, x, y) { if (e !== P) return PN0(e, x, y); for (let r = 0; r < 4; r++) for (const [dx, dy] of [[0, 0], ...DIRS]) { const nx = x + dx * r, ny = y + dy * r; if (passable(nx, ny) && !entAt(nx, ny)) { P.x = nx; P.y = ny; return; } } }; }

/* ---------- 窩的口：知道的人撥開刺叢鑽進去 ---------- */
const qqDenKnown = () => !!(evS().known.qq || evIn() === 'qq' || evS().left.qq);
const qqInDen = () => P.x > QQD.rect[0] && P.x < QQD.rect[2] && P.y > QQD.rect[1] && P.y < QQD.rect[3];
ODEF[O.QQ_HBUSH].use = () => {
  if (qqInDen()) { placeNear(P, ...QQD.out); log('你從刺叢的口鑽了出去。'); return UI.refresh(); }
  if (!qqDenKnown()) return log('刺叢太密，鑽不過去。');
  actRing(10, '撥開刺叢', () => { passTime(10, { safe: 1 }); placeNear(P, ...QQD.in); log('你撥開刺叢鑽了進去。裡頭是斷路幫的窩。', 'crime'); UI.refresh(); });
};
ODEF[O.QQ_HBUSH].hint = () => (qqInDen() ? { how: '撞上去', act: '鑽出去', t: '', st: '', off: false } : qqDenKnown() ? { how: '撞上去', act: '撥開刺叢鑽進窩', t: '10 分', st: '', off: false } : null);
ODEF[O.QQ_HUTW].use = ODEF[O.QQ_HUT].use = () => log('當家的棚屋，門口掛著獸皮。當家的不讓人進。');

/* ---------- 動手：寨裡的人變成敵人（打死的不算殺無辜）；打光了路障倒、窩散 ---------- */
function qqFight(e) {
  const site = DEF[e.def].qq, s = qqS(); s.fight[site] = 1; let me = null;
  for (const o of S.ents.slice()) {
    if (!qqNpc(o) || DEF[o.def].qq !== site || o.dead) continue;
    const m = spawnFoe(DEF[o.def].foe, o.x, o.y); m.qqs = site; m.hp = Math.max(1, Math.round(m.mhp * o.hp / o.mhp)); S.ents.splice(S.ents.indexOf(o), 1); alertFoe(m);
    if (o === e) me = m;
  }
  if (HEAD && HEAD.e === e) headClose();
  if (evIn() === 'qq') { log('你對自己人動手了。窮奇寨容不下你。', 'bad'); evLeave(false); }
  return me;
}
{ const HO0 = hitOn; hitOn = function (e, o) { if (qqNpc(e) && !e.dead) e = qqFight(e) || e; return HO0(e, o); }; }
function qqFightCheck() {
  const s = qqS();
  for (const site of Object.keys(s.fight)) {
    const ms = S.ents.filter(e => e.qqs === site && !e.dead);
    if (!ms.length) { delete s.fight[site]; qqRazed(site); continue; }
    if (ms.every(m => mdist(m, P) > 20)) { for (const m of ms) S.ents.splice(S.ents.indexOf(m), 1); delete s.fight[site]; }   // 你跑遠了：散了的人回去，照舊守著
  }
}
function qqRazed(site) {
  const s = qqS(), R = twS().reg;
  if (site === 'block') { s.raze = day() + QQ.RAZE.days - 1; log(`路障被你端了。拒馬翻進了溝裡，${QQ.RAZE.days} 天內沒人守。`, 'good'); }
  else { R.crew = 0; lawDeed('clear_camp', true); log('斷路幫的窩被你端了。', 'good'); }
  townShift('B', QQ.RAZE.power); favorAdd(QQ.RAZE.favor, '清剿斷路幫', 'huiyao');
  if (!evIn()) { const E = evS(); E.host.qq = (E.host.qq || 0) + QQ.GRUDGE; log('窮奇寨記下了這筆帳。', 'bad'); }
  if (typeof facBanner === 'function') facBanner(site === 'block' ? '端了岔口路障' : '端了斷路幫窩');
  qqBarSync(); UI.refresh();
}

/* ---------- 門路：黑攤攤主（惡名以下，或賣給他三回） ---------- */
{ const SS0 = stallSold; stallSold = function (sh, it, k, p) { SS0(sh, it, k, p); if (sh === 'heitan_0' && S) qqS().stall++; }; }
const qqContact = () => !evIn() && !evS().left.qq && !evS().known.qq && (['bad', 'xiong'].includes(kTier(P.karma)) || qqS().stall >= 3);
{ const to0 = talkOpts;
  talkOpts = function (e, sub, atk) {
    const o = to0(e, sub, atk); if (e.k !== 'npc' || e.st === 's') return o;
    if (!sub && e.def === STALL_NPC && qqContact()) o.push({ act: 'qqask', label: '打聽門路', extra: '道上的事・半小時', cls: 'crime' });
    if (sub === 1 && evIn() === 'qq' && evS().rank >= 1 && onWild() && !inTown(P.x, P.y) && !qqNpc(e)) { const left = qqS().whistle + QQ.WHISTLE.every - day();
      o.splice(o.length - 1, 0, { act: 'qqwhistle', label: '喚獸哨', extra: left > 0 ? `還要 ${left} 天` : `喚狼嚇人・${Math.round(QQ.WHISTLE.p * 100)}%`, cls: 'crime', dis: left > 0 }); }
    return o;
  };
}
{ const ip0 = interactPanel;
  interactPanel = function (e, line) {
    ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on) return;
    HEAD.on.qqask = function () { actRing(30, '打聽門路', () => { passTime(30, { safe: 1 }); evS().known.qq = 1; const t = '「想吃道上的飯？岔口往礦場的路障是斷路幫的。跟守卡的說是我叫你去的，他帶你見當家。」'; log(`${eName(e)}壓低聲音：${t}`, 'crime'); say(e, t); }); };
    HEAD.on.qqwhistle = function () { headClose(); qqWhistle(e); };
  };
}
function qqWhistle(e) {
  qqS().whistle = day();
  actRing(6, '吹喚獸哨', () => {
    endTurn(); if (rnd() >= QQ.WHISTLE.p) { log('哨子吹了半天，林子裡沒動靜。'); return; }
    const w = spawnFoe('wolf', e.x, e.y); placeNear(w, e.x + 2, e.y); alertFoe(w);
    let v = e.gold; for (const it of e.inv) { S.gitems.push({ x: e.x, y: e.y, id: it.id, n: it.n, z: -1, st: 1 }); v += ITEMS[it.id].v * it.n; }
    if (e.gold) S.gitems.push({ x: e.x, y: e.y, id: 'gold', n: e.gold, z: -1 });
    e.inv = []; e.gold = 0; e.st = 'f'; e.anger = 40; UI.emote(e, '狼！'); log(`林子裡竄出一頭狼，${eName(e)}丟下東西就跑。`, 'crime');
    crime('rob', { victim: e, value: v });
  }, { crime: true, still: 1 });
}

/* ---------- 當家的、守卡頭目的頭上 ---------- */
{ const UI0 = UI.interact; UI.interact = (e) => {
  if (qqNpc(e) && e.st !== 'h' && e.st !== 'f' && e.st !== 's' && !e.down) { if (e.def === 'qq_boss') return qqBossHead(e); if (DEF[e.def].qq === 'block') return qqTollHead(e); }
  if (e.qqp && e.st === 'n' && !e.down && e.qqWait) return qqPassHead(e);
  return UI0(e);
}; }
function qqBossHead(e, line) {
  const E = evS(), Q = EVIL.qq;
  const jl = () => { const j = E.job; if (j) return j.st === 'done' ? `「${Q.jobs[j.id].n}辦好了？拿來。」` : `「${Q.jobs[j.id].n}還沒辦好。」`; const id = evOffer(); return id && !E.offer.took ? `「今天的差事：${Q.jobs[id].n}。${Q.jobs[id].how}」` : '「今天沒差事了，明天再來。」'; };
  headOpen({ kind: 'ent', e, line: line || (E.left.qq ? '「叛寨的還敢回來？」' : E.in === 'qq' ? jl() : E.oath ? '「投名狀呢？」' : '「誰帶你來的？」'),
    rows() {
      const r = [{ act: 'talk', label: '交談' }];
      if (E.left.qq) { if (E.host.qq > 0) r.push({ act: 'qqpayoff', label: '賠錢了結', extra: `${evPayCost('qq')} 兩・寨裡不再追你`, dis: P.gold < evPayCost('qq') }); }
      else if (E.in === 'qq') {
        const j = E.job, id = evOffer();
        if (!j && id && !E.offer.took) r.push({ act: 'qqjob', label: `接差事：${Q.jobs[id].n}`, extra: Q.jobs[id].how });
        if (j && j.st === 'on' && Q.jobs[j.id].hand) { const h = Q.jobs[j.id].hand(); r.push({ act: 'qqhand', label: h.label, extra: h.extra, dis: !h.ok }); }
        if (j && j.st === 'done') r.push({ act: 'qqdone', label: '交差', extra: `門功 +${EVD.JOB.rep[E.rank]}` });
        const n = evNext(); if (n) r.push({ act: 'qqrank', label: `升為${evRankName('qq', E.rank + 1)}`, extra: n.map(c => (c.ok ? '✓' : '✗') + c.t).join('・'), dis: !n.every(c => c.ok) });
        r.push({ act: 'qqquit', label: '叛寨', extra: '交回寨旗・追殺', cls: 'danger' });
      } else if (E.oath) { r.push({ act: 'qqoath', label: `交 ${Q.oath.give.silver} 兩`, extra: E.oath.rob ? '' : '先去劫一趟', dis: !E.oath.rob || P.gold < Q.oath.give.silver }, { act: 'qqoathm', label: `交 ${Q.oath.give.marked} 件贓物`, extra: E.oath.rob ? '有記號的貨' : '先去劫一趟', dis: !E.oath.rob }); }
      else if (qqDenKnown()) r.push({ act: 'qqjoin', label: '入夥', extra: `投名狀：${Q.oath.label}・${Q.oath.days} 天` });
      return [r];
    },
    on: {
      talk() { this.line = pick(DEF[e.def].lines); },
      qqjob() { evJobTake(); this.line = '「去吧。」'; },
      qqhand() { const t = Q.jobs[E.job.id].give(); this.line = t; },
      qqdone() { const t = evJobTurnIn(); this.line = t || '「好。」'; UI.refresh(); },
      qqrank() { if (evPromote()) this.line = `「從今天起，你是${evRankName('qq')}。」`; },
      qqquit() { evLeave(true); headClose(); say(e, '「滾。出了這個窩，你就是寨裡的仇人。」'); },
      qqpayoff() { if (evPayOff('qq')) this.line = '「錢收了，帳清了。別再讓我看見你。」'; },
      qqjoin() { evOath('qq'); this.line = '「投名狀：劫一趟過路的，再把買路錢交上來。三天。」'; },
      qqoath() { this.line = evOathGive('silver'); },
      qqoathm() { this.line = evOathGive('marked'); }
    } });
}

/* ---------- 過路的（守卡、劫道共用）：從路那頭走過來，到了跟前頭上出選項 ---------- */
function qqWalk(e, to, done) {
  let n = 0;
  const step = () => {
    if (e.dead || !S.ents.includes(e) || e.st !== 'n') return;
    if ((e.x === to[0] && e.y === to[1]) || n++ > 40) return done && done();
    stepTo(e, to[0], to[1]);
    if (window.ACT_FAST) step(); else setTimeout(step, 170);
  };
  step();
}
function qqPasser(kind, at, seed) {
  if (!kind) { const W = QQ.WHO, tot = W.reduce((a, w) => a + w[1], 0); let r = wr('qq:who:' + seed, day(), 0) * tot; kind = W[0][0]; for (const w of W) { r -= w[1]; if (r < 0) { kind = w[0]; break; } } }
  const w = QQ.WHO.find(x => x[0] === kind), m = mkNpc(DEF['qq_p_' + kind]);
  Object.assign(m, { id: 'qqp' + S.t + '_' + seed, qqp: kind, gold: ri(w[2][0], w[2][1]), armed: kind !== 'patrol' && rnd() < w[3], inv: [] });
  if (kind === 'merchant') m.inv.push({ id: pick(AMB.star), n: 1 }); else if (kind === 'salt') m.inv.push({ id: 'salt', n: 2 }); else if (kind === 'herb') m.inv.push({ id: 'pot_hp', n: 1 });
  placeNear(m, at[0], at[1]); S.ents.push(m); return m;
}
function qqPassGo(e, back) {
  e.qqWait = 0;
  if (!back) { qqS().lift = S.t + 20; qqBarSync(); }
  qqWalk(e, back ? QQB.from : QQB.to, () => { e.qqGone = 1; });
  if (window.ACT_FAST || mdist(e, P) > 12) e.qqGone = 1;
}
function qqPassHead(e) {
  const s = qqS(), sh = s.shift, amb = !sh, k = e.qqp, fee = qqFee(), flag = countItem('qq_flag') && evS().rank >= 1, th = Math.min(0.95, threatP() + (flag ? 0.15 : 0));
  const after = (back) => { headClose(); qqPassGo(e, back); if (sh) qqShiftNext(); else if (s.amb) s.amb.until = S.t + 10; };
  headOpen({ kind: 'ent', e, line: QQ_WHO_N[k][2],
    rows() {
      if (amb) return [[{ act: 'qqshout', label: '喊話', extra: `留下買路財・${Math.round(th * 100)}%${flag ? '・亮出寨旗' : ''}`, cls: 'crime' }, { act: 'qqhit', label: '動手', extra: '搶', cls: 'danger' }, { act: 'qqlet', label: '放他走' }]];
      if (k === 'patrol') return [[{ act: 'qqlet', label: '放行', extra: '官兵惹不起' }, { act: 'qqhit', label: '動手', extra: '傷官', cls: 'danger' }]];
      return [[{ act: 'qqtoll', label: `照章收 ${fee} 兩`, extra: e.gold >= fee ? '' : '他身上沒這麼多', dis: e.gold < fee },
        { act: 'qqext', label: `加價勒索 ${QQ.GATE.extort} 兩`, extra: `${Math.round(th * 100)}%・不成他掉頭走`, cls: 'crime' },
        { act: 'qqrob', label: '搶', extra: e.armed ? '他帶著傢伙・會動手' : '全拿', cls: 'crime' },
        { act: 'qqlet', label: k === 'refugee' ? '放他走' : '放行', extra: `不收錢・門功 −${QQ.GATE.freeRep}` }]];
    },
    on: {
      qqtoll() { e.gold -= fee; sh.got += fee; say(e, '「給、給……」'); UI.float(P.x, P.y, `+${fee} 兩（寨裡的）`, '#f2c94d'); after(false); },
      qqext() { if (rnd() < th) { const n = Math.min(e.gold, QQ.GATE.extort); e.gold -= n; sh.got += n; lawDeed('extort', true, e); UI.float(P.x, P.y, `+${n} 兩（寨裡的）`, '#f2c94d'); say(e, '「強盜……」'); after(false); } else { say(e, '「不過了！我繞遠路！」'); after(true); } },
      qqrob() { if (e.armed) { headClose(); e.st = 'h'; e.anger = 60; say(e, '「找死！」'); if (sh) sh.fight = 1; return; } qqRobAll(e, sh); after(true); },
      qqlet() { if (sh) sh.freed++; say(e, k === 'refugee' ? '「謝謝、謝謝……」' : '「……」'); after(false); },
      qqshout() { if (rnd() < th) { qqRobAll(e, null); after(true); } else { say(e, '「救命啊——！」'); e.st = 'f'; e.anger = 30; headClose(); if (s.amb) s.amb.until = S.t + 10; } },
      qqhit() { headClose(); e.qqWait = 0; if (sh) sh.fight = 1; playerAttack(e); endTurn(); }
    } });
}
// 全拿：錢、貨（有記號）；劫道是一半交給跟來的嘍囉
function qqRobAll(e, sh) {
  let v = e.gold; const half = !sh && qqS().amb && qqS().amb.gang;
  for (const it of e.inv) { addItem(it.id, it.n, 1); v += ITEMS[it.id].v * it.n; }
  const g = half ? Math.floor(e.gold / 2) : e.gold; if (sh) sh.got += e.gold; else P.gold += g;
  e.inv = []; e.gold = 0; e.st = 'f'; e.anger = 30;
  log(`${eName(e)}把身上的東西全掏了出來${half ? `；錢分一半給跟來的弟兄，你拿 ${g} 兩` : ''}。`, 'crime'); UI.float(P.x, P.y, sh ? '搶了' : `+${g} 兩`, '#f2c94d');
  crime('rob', { victim: e, value: v }); UI.refresh();
}
// 劫道的差事、投名狀：搶到過路的就算
DEED_HOOKS.push((kind, r) => { if (kind === 'rob' && r.victim && r.victim.qqp && evJob('qq_rob')) { evJobDone('qq_rob'); townShift('B', QQ.ROB_POWER); } });

/* ---------- 守卡：站在拒馬旁，過路的一個一個來 ---------- */
function qqShiftStart() {
  const s = qqS(); s.shift = { n: ri(QQ.GATE.n[0], QQ.GATE.n[1]), i: 0, got: 0, freed: 0 };
  placeNear(P, ...QQB.post); log(`你接過刀站到拒馬邊上。今天要守 ${s.shift.n} 撥過路的，收夠 ${QQ.GATE.quota} 兩算上評。`, 'crime'); UI.refresh(); qqShiftNext(1);
}
function qqShiftNext(first) {
  const s = qqS(), sh = s.shift; if (!sh) return;
  const go = () => {
    if (!s.shift) return;
    if (sh.i >= sh.n) return qqShiftEnd();
    sh.i++; const e = qqPasser(null, QQB.from, sh.i); e.qqWait = 1;
    qqWalk(e, QQB.stop, () => { if (s.shift && mdist(P, { x: QQB.post[0], y: QQB.post[1] }) <= 2) { e.fx = -1; qqPassHead(e); } });
  };
  if (first) return go();
  actRing(Math.round(QQ.GATE.mins / sh.n), '守卡', () => { passTime(Math.round(QQ.GATE.mins / sh.n), { safe: 1 }); go(); });
}
function qqShiftEnd() {
  const s = qqS(), sh = s.shift; s.shift = null; if (!sh) return;
  const G = QQ.GATE, grade = sh.got >= G.quota ? 2 : sh.got >= G.quota / 2 ? 1 : 0;
  townShift('B', G.power); favorAdd(G.favor, '替斷路幫守卡', 'huiyao'); if (grade === 2) evFeat('qq:top');
  evJobDone('qq_gate', { got: sh.got, freed: sh.freed, grade });
  const g = qqGuard(); const t = ['「就這麼點？」', '「還行。」', '「好！今天收得漂亮。」'][grade]; if (g) say(g, t);
  log(`守卡收工：收了 ${sh.got} 兩，${['下評', '中評', '上評'][grade]}。`, grade ? 'good' : 'bad'); UI.refresh();
}
// 走開了就算擅離
function qqShiftLeave() { const s = qqS(); if (s.shift && mdist(P, { x: QQB.post[0], y: QQB.post[1] }) > 3 && !ACT) { s.shift = null; log('你丟下路口走了。這趟守卡算是砸了。', 'bad'); } }

/* ---------- 劫道、劫鏢：路邊的草窩埋伏 ---------- */
function qqAmbOK() { const o = evS().oath; return evJob('qq_rob') || evJob('qq_escort') || (o && !o.rob); }
function qqAmbush(esc) {
  actRing(QQ.AMB_MINS, '埋伏', () => {
    passTime(QQ.AMB_MINS, { safe: 1 }); if (S.over) return;
    const s = qqS(), gang = evIn() === 'qq'; s.amb = { until: S.t + 120, gang };
    if (gang) for (const dx of [-1, 1]) { const m = mkNpc(DEF.qq_amb); m.id = 'qqa' + dx; m.qqa = 1; placeNear(m, P.x + dx, P.y); if (esc) m.follow = 1; S.ents.push(m); }
    const ry = P.y + 1;
    if (esc) {
      const n = ri(QQ.ESCORT.goods[0], QQ.ESCORT.goods[1]);
      for (const dx of [4, 5]) { const m = spawnFoe('qq_biao', P.x + dx, ry); placeNear(m, P.x + dx, ry); m.qqEsc = n; alertFoe(m); }
      log('一輛鏢車從路那頭過來，兩個鏢師拔刀護在車前。', 'crime'); return;
    }
    const e = qqPasser(pick(['herb', 'merchant', 'salt', 'refugee']), [P.x + 7, ry], 'amb'); e.qqWait = 1;
    log(`路那頭來了一個${eName(e)}。`, 'crime');
    qqWalk(e, [P.x, ry], () => qqPassHead(e));
  }, { crime: true });
}
KILL_HOOKS.push((e) => {
  if (!e.qqEsc || S.ents.some(o => o !== e && o.qqEsc && !o.dead)) return;
  for (let i = 0; i < e.qqEsc; i++) S.gitems.push({ x: e.x, y: e.y, id: pick(AMB.star), n: 1, z: -1, st: 1 });
  log('鏢師都倒了。鏢車上的貨散了一地。', 'good'); townShift('B', QQ.ROB_POWER); if (evJob('qq_escort')) evJobDone('qq_escort');
  const s = qqS(); if (s.amb) s.amb.until = S.t + 10;
});
ODEF[O.QQ_AMB].hint = () => (qqAmbOK() ? { how: '走上去', act: evJob('qq_escort') ? '埋伏劫鏢' : '埋伏劫道', t: '1 小時', st: '', off: false } : null);
ODEF[O.QQ_WATCH].hint = () => (evJob('qq_scout') ? { how: '走上去', act: '躲著盯官道的巡邏', t: '2 小時', st: inHours(hour(), QQ.SCOUT.hours) ? '' : '白天才有巡邏', off: false } : null);
function qqScout() {
  if (!inHours(hour(), QQ.SCOUT.hours)) return log('這個時辰官道上沒有巡邏。白天再來。');
  const e = qqPasser('patrol', [GATE_X + 1, TOWN[3] + 2], 'scout'); qqWalk(e, [GATE_X + 1, FORK[1] - 1], () => { e.qqGone = 1; });
  actRing(120, '盯梢', () => {
    passTime(120, { safe: 1 }); e.qqGone = 1;
    if (rnd() < qqSpotP()) { log('巡邏的兵往石頭這邊看了一眼，你只好縮回去。今天的差事砸了。', 'bad'); evS().job = null; return; }
    evFeat('qq:guard'); evJobDone('qq_scout'); log('你記下了巡邏走的路、換班的時辰。', 'good');
  });
}
{ const MS0 = mapStepped; mapStepped = function () {
  const r = MS0(); if (!S || S.over || S.arrest || !onWild() || P._away) return r;
  qqShiftLeave(); qqStopCheck();
  const o = OB[K(P.x, P.y)];
  if (o === O.QQ_AMB && qqAmbOK() && !qqS().amb && !HEAD && !ACT) { const esc = !!evJob('qq_escort'); UI.choice('草窩', esc ? '路邊的長草，蹲下去從路上看不見。鏢車 1 小時內會過。' : '路邊的長草，蹲下去從路上看不見。', [[esc ? '埋伏劫鏢・1 小時' : '埋伏・1 小時', () => qqAmbush(esc)]]); }
  if (o === O.QQ_WATCH && evJob('qq_scout') && !HEAD && !ACT) UI.choice('大石頭', '躲在石頭後面看得見官道。', [['盯梢・2 小時', qqScout]]);
  return r;
}; }

/* ---------- 窮奇寨登記（evil.js 的框架讀這個） ---------- */
const qqMarked = () => P.inv.filter(it => it.st && !SHL_DATA.BASES[it.id]);
const qqArms = () => P.inv.filter(it => ITEMS[it.id].t === 'weapon' && !it.eq);
function qqTake(list, n) { let v = 0; for (const it of list.slice()) { const k = Math.min(n, it.n); v += ITEMS[it.id].v * k; removeItem(P.inv.indexOf(it), k); n -= k; if (!n) break; } return v; }
EVIL.qq = {
  n: '窮奇寨', short: '斷路幫', ranks: ['嘍囉', '小頭目', '當家'], merit: [0, 12, 36], days: [0, 0, 30], karma: [KT_G, KT_G, KT_N],
  feat: [null, { key: 'qq:top', label: '守卡拿過上評' }, { key: 'qq:guard', label: '替寨裡探過一次巡邏' }],
  oath: { label: '劫一趟過路的貨，再把買路錢交給幫裡', give: { silver: 15, marked: 3 }, days: EVD.OATH_DAYS },
  mark: { item: 'qq_flag', n: '寨旗', at: 1 },
  hunt: { start: 40, noFlag: 10, p: [0.25, 0.40], foes: [['qq_hunter'], ['qq_hunter', 'qq_hunter']], pay: 8, title: '寨裡的追兵', text: '路邊的草叢裡站起幾個人，腰上掛著獨眼旗。窮奇寨不放叛寨的人。' },
  boss: 'qq_boss', stance: '偏邪',
  jobs: {
    qq_gate: { n: '守卡', ic: 'w_saber', min: 0, w: 3, how: '到岔口路障找守卡的上工，守 4 小時。',
      rep: (j) => Math.max(0, QQ.GATE.rep[j.grade] - QQ.GATE.freeRep * j.freed),
      pay: (j) => { const n = QQ.GATE.base + Math.round(j.got * QQ.GATE.share); P.gold += n; return `「收了 ${j.got} 兩，你分 ${n} 兩。」`; } },
    qq_rob: { n: '劫道', ic: 'o_dagger', min: 0, w: 3, how: '官道西段路邊有草窩，蹲著等過路的。' },
    qq_fence: { n: '銷贓', ic: 'parcel', min: 0, w: 2, how: `帶 ${QQ.FENCE.n} 件有記號的貨來，寨裡出得掉。`,
      hand: () => { const c = qqMarked().reduce((a, it) => a + it.n, 0); return { label: `交 ${QQ.FENCE.n} 件贓物`, extra: `身上 ${c} 件・八成價`, ok: c >= QQ.FENCE.n }; },
      give: () => { if (qqMarked().reduce((a, it) => a + it.n, 0) < QQ.FENCE.n) return '「不夠。」'; const n = Math.round(qqTake(qqMarked(), QQ.FENCE.n) * (1 - QQ.FENCE.keep)); P.gold += n; evJobDone('qq_fence'); return `「貨收了，${n} 兩拿去。」`; } },
    qq_scout: { n: '探巡邏', ic: 'ui_explore', min: 0, w: 2, how: '灰窯南門外官道邊有塊大石頭，白天躲著記下巡邏的路。', pay: () => { P.gold += QQ.SCOUT.silver; return `「好。${QQ.SCOUT.silver} 兩茶錢。」`; } },
    qq_arms: { n: '收刀', ic: 'w_blade', min: 1, w: 2, how: `寨裡缺傢伙，弄 ${QQ.ARMS.n} 把兵器來。`,
      hand: () => { const c = qqArms().reduce((a, it) => a + it.n, 0); return { label: `交 ${QQ.ARMS.n} 把兵器`, extra: `身上 ${c} 把（沒拿在手上的）`, ok: c >= QQ.ARMS.n }; },
      give: () => { if (qqArms().reduce((a, it) => a + it.n, 0) < QQ.ARMS.n) return '「不夠。」'; const n = Math.round(qqTake(qqArms(), QQ.ARMS.n) * 0.6 * QQ.ARMS.mult); P.gold += n; evJobDone('qq_arms'); return `「好傢伙。${n} 兩。」`; } },
    qq_escort: { n: '劫鏢', ic: 'w_blade', min: 2, w: 1, how: '帶兩個弟兄到官道西段的草窩，等鏢車。' }
  }
};
// 守卡要在路障找守卡頭目上工（加在他頭上）
{ const TH0 = qqTollHead; qqTollHead = function (g) {
  TH0(g); if (!HEAD || HEAD.e !== g || !evJob('qq_gate') || qqS().shift) return;
  const r0 = HEAD.rows; HEAD.rows = function () { const r = r0.call(this); r[0].push({ act: 'qqshift', label: '上工', extra: '守卡 4 小時' }); return r; };
  HEAD.line = '「自己人。今天輪你守？」'; HEAD.on.qqshift = function () { headClose(); qqShiftStart(); }; headRender();
}; }
