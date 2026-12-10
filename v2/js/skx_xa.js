'use strict';
/* V2-XA 請教收尾（docs/plan/v2-workitems-1208.md 第三段）。放在 child.js 前面、所有 skx_*.js 後面（登記表這時已經齊了）。
 * 1. 缺的兩位師父上圖（都在渡陰關那張圖 guandao）：
 *    - 鬥坑的老拳師 xa_laoquan：骰坊鬥坑開門（入夜、鬼市開著）時站在坑邊東北角，其餘時候坐在後巷鬥坑門外歇著。教〈內勁〉t_inner、〈靠打〉quan_kao。
 *    - 無旗刀客 xa_daoke：原會比武大會期間（tournOn，08–18 時）站在破曉營校場白灰圈東邊，平日坐在伙房柴堆旁。教〈拖刀〉dao_tuo：
 *      大會期間跟他「比一場」（借 evt_fest.js 路上挑戰那一套：畫地為圈、不致死、強度 4＝無旗刀客），贏過一次就肯教；平日好感 20 也肯教。
 *    登記表的 who 在執行期改成這兩個人（skx_we.js、skill_wu.js 不動）；添炭的巫祝 cult_wz 是怪、請教不到，那兩條拿掉（另有寨主、撿骨師教）。
 * 2. 請教要交的東西統一成 teach[].take（skill_teach.js 處理、學成才扣）：skx_wg.js 的 bring、skx_wk.js 的 D.wksTake 在這裡轉過去，
 *    原本 skx_wk.js 包 learnSk 扣東西的那段因為 wksTake 沒了就不再扣；why() 裡「要帶…」那段拿掉（小卡另寫，免得寫兩次）。
 * 3. 一天一次改成每位師父一天一次：在 skill_teach.js（P.skAsk 變成 { def: 那天 }；舊檔的數字在這裡清掉）。
 * 4. 送書：送給教那一項熟練的師父、或讀書人（書攤攤主之類），好感多加 XA_BOOK_AFF，回一句話。
 * 5. 行囊格子：讀過的書左上角一個小書簽記號（包 gridHTML，只認行囊那幾格用的 bagMark）。
 * 6. 〈借命咒〉的書：沒學〈裂骨咒〉時讀它，只翻半個時辰、不記「讀過」；學會裂骨咒那一刻，身上帶著就自動讀通。
 * V2-YB：換地方（後巷↔鬥坑、伙房↔校場）你在場時照作息走過去，不再瞬移。
 * 存檔：S.xa { dk 贏過刀客的那天 }（缺了補）。物件編號 1550–1559 保留，這一件沒用到。 */
const XA_BOOK_AFF = 4;   // 送對的人：比一般禮物多的好感
const XA_DK_AFF = 20;    // 平日跟刀客熟到這個好感才肯教
const XA_DK_S = 4;       // 跟刀客比一場：比武的強度 4（無旗刀客）
const xaS = () => S.xa || (S.xa = { dk: 0 });

/* ---------- 兩位師父 ---------- */
const XA_PIT = [29, 64], XA_ALLEY = [23, 58];         // 鬥坑裡坑邊東北角；後巷鬥坑那扇門外
const XA_RING = [80, 15], XA_REST = [72, 19];         // 校場白灰圈東邊；伙房柴堆旁
DEF.xa_laoquan = { id: 'xa_laoquan', n: NPC_GEN.nameOf('xa_laoquan', 'soldier', 'm'), role: '鬥坑的老拳師', job: 'soldier', temper: 'frank', lvl: 9, brave: 1, map: 'guandao',
  look: { head: 'bald', hair: '#8a847a', skin: 2, body: 'tunic', cloth: '#5a4636', pants: '#3a3430', trim: '#a8482a' }, pos: XA_ALLEY.slice(), sched: [[0, XA_ALLEY[0], XA_ALLEY[1], 0]],
  lines: ['「拳頭硬不算本事，挨得住才算。」', '「我在這坑裡打了十九年，牙掉了七顆，一場沒認過輸。」', '「年輕人出拳全憑一口氣，氣一斷就是挨揍的命。」', '「想跟我學？先下坑去贏幾場，讓我看看你挨不挨得住。」'] };
DEF.xa_daoke = { id: 'xa_daoke', n: NPC_GEN.nameOf('xa_daoke', 'soldier', 'm'), role: '無旗刀客', job: 'soldier', temper: 'quiet', lvl: 10, brave: 1, map: 'guandao',
  look: { head: 'short', hair: '#2a2420', skin: 1, body: 'tunic', cloth: '#3a3a44', pants: '#2a2a30', trim: '#8a2a20' }, pos: XA_REST.slice(), sched: [[0, XA_REST[0], XA_REST[1], 0]],
  lines: ['「不掛旗，誰的飯也不吃。」', '「刀往回拖的時候最狠，沒人防得住往回走的刀。」', '「比武大會那幾天我在校場，想討教就下圈來。」'] };
for (const id of ['xa_laoquan', 'xa_daoke']) AFF_GIFT[id] = GIFT_JOB.soldier;
WC_SAY.xa_laoquan = ['「勁是從地上來的，腳底板踩實了，腰一擰，拳頭才有東西。」', '（老拳師叫你扎著馬挨了他四個時辰的推，推到你站得穩為止。）'];
WC_SAY.xa_daoke = ['「拖刀不是逃。看起來退，刀是往回咬的。」', '（刀客拿刀背跟你走了四個時辰，進一步、退半步、往回一拖。）'];
const xaTourn = () => typeof tournOn === 'function' && tournOn() && TN === TN_LAY.local;   // 原會在破曉營校場
function xaSpot(id) {
  if (id === 'xa_laoquan') return typeof casOpen === 'function' && casOpen() ? [XA_PIT, 0] : [XA_ALLEY, 1];
  const h = hour(); return xaTourn() && h >= 8 && h < 18 ? [XA_RING, 0] : [XA_REST, 1];
}
let XA_OUT = null;   // 正在跟你比的刀客（人先收起來，比完放回）
let XA_T = null;     // 上一次對位置的 [S, 時刻]：隔了一段（你剛到這張圖、讀檔、測試撥鐘）才直接放到位，你在這張圖上時照作息走過去（V2-YB）
function xaSync() {
  if (mapId() !== 'guandao') return;
  const jump = !XA_T || XA_T[0] !== S || Math.abs(S.t - XA_T[1]) > 10; XA_T = [S, S.t];
  for (const id of ['xa_laoquan', 'xa_daoke']) {
    if (id === 'xa_daoke' && XA_OUT) continue;
    let e = S.ents.find(x => x.def === id);
    if (!e) { e = mkNpc(DEF[id]); refreshBag(e); S.ents.push(e); }
    if (e.dead || e.st !== 'n' || e.follow || (HEAD && HEAD.e === e) || (PANEL && PANEL.e === e)) continue;
    const [p, sit] = xaSpot(id), k = p.join(',');
    if (e.xaK !== k) { e.xaK = k; if (jump) { e.x = p[0]; e.y = p[1]; e._path = null; placeNear(e, p[0], p[1]); } }   // 換地方：你不在場就直接放過去，在場的走過去（npcTurn）
    e.anim = sit && mdist(e, { x: p[0], y: p[1] }) <= 1 && !(WC_TA && WC_TA[0] === e) ? 'sit' : e.anim === 'sit' ? undefined : e.anim;   // 走到了才坐
  }
}
{ const t0 = MAPS.guandao.tick; MAPS.guandao.tick = function (o) { t0(o); if (S && !S.over) xaSync(); }; }
// 站著不走開；面朝坑、朝圈
{ const n0 = npcTurn; npcTurn = function (e) {
  if ((e.def === 'xa_laoquan' || e.def === 'xa_daoke') && e.st === 'n' && !e.follow) {
    const [p] = xaSpot(e.def); if (mdist(e, { x: p[0], y: p[1] }) <= 1) { e.fx = -1; return; }
    if (!stepTo(e, p[0], p[1], 4000) && !findPath(e, e.x, e.y, p[0], p[1], 4000)) { e.x = p[0]; e.y = p[1]; e._path = null; placeNear(e, p[0], p[1]); }   // 根本沒路（鬥坑的門剛閂上、人關在裡面）才直接過去
    return;
  }
  return n0(e);
}; }

/* ---------- 跟刀客比一場（大會期間） ---------- */
HB.xa_duel = ['a_attack', '比一場'];
{ const f0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = f0(e, sub, atk); if (sub || e.def !== 'xa_daoke' || e.st !== 'n' || !xaTourn() || xaS().dk) return o;
  o.unshift({ act: 'xa_duel', label: '比一場', extra: tnFight() ? '圈裡還有人在比' : '不致死・畫地為圈・贏了他肯教拖刀', dis: !!tnFight() }); return o;
}; }
{ const f0 = interactPanel; interactPanel = function (e, line) { f0(e, line); if (HEAD && HEAD.e === e && HEAD.on && e.def === 'xa_daoke') HEAD.on.xa_duel = () => { headClose(); xaDuel(e); }; }; }
function xaDuel(e) {
  if (tnFight() || !xaTourn()) return;
  S.ents.splice(S.ents.indexOf(e), 1); XA_OUT = e;
  const f = tnFightStart('chal', XA_DK_S, eName(e), DEF.xa_daoke.look, [P.x, P.y], [e.x, e.y]); tnX().chalF.on = 1; f.aw = 1; f.seen = S.t;
  log(`${eName(e)}用刀鞘在地上劃了一個圈：「出了圈算輸，打到兩成血就停。」`, 'bad');
}
{ const d0 = tnChalDone; tnChalDone = function (won) {
  if (!XA_OUT) return d0(won);
  const e = XA_OUT; XA_OUT = null; S.ents.push(e); placeNear(e, e.x, e.y);
  if (won) { xaS().dk = day(); e.aff = Math.min(100, (e.aff || 0) + 5); log(`${eName(e)}收了刀：「好。拖刀，我教你。」（找他「請教」）`, 'good'); }
  else log(`${eName(e)}收了刀：「再練練。大會還沒完，明天再來。」`, 'npc');
  save();
}; }
// 拖刀的條件：贏過他一場；不然平日要熟
const xaDkWhy = () => {
  if (xaS().dk) return '';
  if (xaTourn()) return '比武大會期間，先跟他比一場、贏了才肯教';
  const e = mapEnts('guandao').find(x => x.def === 'xa_daoke' && !x.dead), a = Math.round((e && e.aff) || 0);
  return a >= XA_DK_AFF ? '' : `要跟他熟（好感 ${a}／${XA_DK_AFF}），或等比武大會時贏他一場`;
};

/* ---------- 登記表收尾：who 換真人、bring／wksTake 併成 take ---------- */
const XA_WHO = { 'role:laoquan': ['xa_laoquan', '渡陰關骰坊鬥坑：入夜開門時在坑邊，白天在後巷門外'], 'role:daoke': ['xa_daoke', '破曉營：比武大會期間在校場圈邊，平日在伙房柴堆旁'] };
function xaFix() {
  for (const D of Object.values(SKT)) {
    if (!D.teach) continue;
    D.teach = D.teach.filter(t => t.who !== 'cult_wz');   // 怪，請教不到
    for (const t of D.teach) {
      const w = XA_WHO[t.who]; if (w) { t.who = w[0]; t.at = w[1]; delete t.whoN; if (w[0] === 'xa_daoke') t.why = xaDkWhy; }
      if (t.bring) { t.take = Object.assign(t.take || {}, Object.fromEntries(t.bring)); delete t.bring; }
      if (D.wksTake) t.take = Object.assign(t.take || {}, { [D.wksTake[0]]: D.wksTake[1] });
      if (t.take && t.why && !t.xaW) { const w0 = t.why; t.why = () => (w0() || '').split(/[、・]/).filter(s => s && !/^要帶/.test(s)).join('、'); t.xaW = 1; }
    }
    delete D.wksTake;   // skx_wk.js 包 learnSk 扣東西的那段就不再扣（改由 wcTeach 學成時扣）
  }
  WC_TN = -1;   // 請教的索引重掃
  if (typeof P !== 'undefined' && P && P.skAsk !== undefined && (typeof P.skAsk !== 'object' || !P.skAsk)) P.skAsk = {};   // 舊檔：全局一天一次的那個數字
}
xaFix();
{ const f0 = skFix; skFix = function () { f0(); xaFix(); xaS(); }; }

/* ---------- 送書：送對的人加好感 ---------- */
// 這本書講哪一項熟練（抄本是煉藥）
const xaBookProf = (id) => { const I = ITEMS[id]; if (I.rx) return ['yao']; const sk = wcSkOf(id), B = WC_BN[I.n]; return sk.length ? sk.map(D => D.prof) : B && B.seed ? [B.seed.prof] : []; };
const xaReader = (def) => /書|先生|塾|師爺|帳房/.test((DEF[def] && DEF[def].role) || '');
{ const g0 = giveGift; giveGift = function (e, idx) {
  const it = P.inv[idx], n0 = it && it.n, I = it && ITEMS[it.id];
  if (!I || I.t !== 'book' || e.k !== 'npc') return g0(e, idx);
  const pf = xaBookProf(it.id), master = wcTeaches(e.def).some(([D]) => pf.includes(D.prof)), r = g0(e, idx);
  if ((master || xaReader(e.def)) && (P.inv[idx] !== it || it.n !== n0)) {
    e.aff = Math.min(100, (e.aff || 0) + XA_BOOK_AFF); UI.emote(e, '♥');
    log(`${eName(e)}：「${master ? `《${I.n}》……這路數我熟。你肯拿來給我，這份心我記著。` : `《${I.n}》，好書。我收著，往後有人問起，就說是你送的。`}」`, 'npc');
  }
  return r;
}; }

/* ---------- 行囊格子：讀過的書一個小記號 ---------- */
document.head.insertAdjacentHTML('beforeend', '<style>.gc .mk u.xa-rd { display: block; width: 6px; height: 10px; background: #ecd38a; box-shadow: 0 0 0 1px #000; clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%); }</style>');
const xaRead = (it) => { const I = ITEMS[it.id]; return !!I && I.t === 'book' && !!(P.bkDone || {})[I.n]; };
{ const g0 = gridHTML; gridHTML = function (list, o) {
  if (o && o.mark === bagMark) o = Object.assign({}, o, { mark: (it, i) => bagMark(it, i) + (xaRead(it) ? '<u class="xa-rd" title="讀過"></u>' : '') });
  return g0(list, o);
}; }

/* ---------- 〈借命咒〉的書：沒學裂骨咒先讀不通，學會裂骨咒那一刻自動讀通 ---------- */
const xaJmBook = (id) => !hasSk('liegu') && SKT.jieming && !hasSk('jieming') && wcSkOf(id).some(D => D.id === 'jieming');
{ const r0 = wcRead; wcRead = function (idx) {
  const it = P.inv[idx]; if (!it || !xaJmBook(it.id)) return r0(idx);
  const I = ITEMS[it.id]; for (const b of WC_BN[I.n].ids) (P.skRead || (P.skRead = {}))[b] = 1;
  actRing(WC_SKIM, '翻書', () => { passTime(WC_SKIM, { safe: 1 }); if (S.over) return; log(`《${I.n}》翻了一遍——字認得，路子卻接在裂骨咒後頭，看不通。先學會裂骨咒，書帶在身上自然讀得通。`, 'bad'); UI.refresh(); }, { anim: 'sit' });
}; }
// 熟練升級時的自動讀通：沒裂骨咒先跳過借命咒那本（不然每升一級都說一次「先學會裂骨咒」、還記成讀過）
{ const a0 = wcAuto; wcAuto = function (prof) {
  if (hasSk('liegu') || !SKT.jieming || !SKT.jieming.book) return a0(prof);
  const R = P.skRead || {}, ids = [].concat(SKT.jieming.book).filter(b => b in R); for (const b of ids) delete R[b];
  try { return a0(prof); } finally { for (const b of ids) R[b] = 1; }
}; }
{ const L0 = learnSk; learnSk = function (id, how, msg) {
  const r = L0(id, how, msg);
  if (r && id === 'liegu' && SKT.jieming) { wcAuto(SKT.jieming.prof); while (WC_PEND.length) gainProf(WC_PEND.shift(), WC_XP); }
  return r;
}; }
{ const c0 = wcCard; wcCard = function (id) { const c = c0(id); return c && xaJmBook(id) ? c + '\n要先會〈裂骨咒〉才讀得通' : c; }; }
