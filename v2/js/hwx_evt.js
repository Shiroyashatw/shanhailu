/* 海內・海外的事（V2-UF）：黑水渡的「兩家火併」「大潮」、奇肱國的「機關失控」、三身國的「逃亡夜」，外加六件路遇。
   事件排程用 revt.js（REVT.<id>）；這裡只管當地看得到的樣子、能插手的地方、沒人管的後果。
   玩家做了什麼記在 S.hwx.ev[id]（用 ev.start 分辨是哪一次）。測試：window.REVT_FORCE = { id, day }；路遇 window.HWX_FORCE = { enc: 'id' }。
   三身國的「逃亡夜」：外村有人不想再換了、想走（老鍾傍晚到碼頭問船錢，沒有人攔他，也沒有人逼他），夜裡換下來的骨機關殘件自己走；沒有人被抓、被賣。
   第 36 批 VF：事情裡的人站到該站的地方（hwxAnchor 包 fest.js 的 festAnchor）、大潮後灘上撿得到海味、事後的話照結果說。 */

Object.assign(REVT, {
  hwx_feud: { n: '兩家火併', region: 'haine', maps: ['heishui'], len: 3, tag: (e) => { const s = hwxEvSt('hwx_feud', e); return s.done ? '火併（' + HWX_FEUD_END[s.done] + '）' : '黑水盟、天星搶一筆貨'; },
    what: '黑水盟跟天星為了一筆沒人認的貨堵了棧橋，兩邊的人都帶了傢伙。', rumor: '黑水渡兩家又要打起來了' },
  hwx_tide: { n: '大潮', region: 'haine', maps: ['heishui'], len: 2, tag: (e) => e.day === 1 ? '大潮・棧橋泡水' : '大潮退了・灘上有東西',
    what: '大潮來了，低棧橋全泡在水裡，碼頭上的貨沒人搬。', rumor: '黑水渡起了大潮' },
  hwx_haywire: { n: '機關失控', region: 'haiwai', maps: ['qigong'], len: 2, tag: (e) => hwxEvSt('hwx_haywire', e).done ? '機關失控（柱子修好了）' : '機關失控・木人亂走',
    what: '奇肱國的木人一個個亂走，燈也一明一滅；聽說是總閣大齒輪柱的毛病。', rumor: '奇肱國的機關全亂了套' },
  hwx_flee: { n: '逃亡夜', region: 'haiwai', maps: ['sanshen'], len: 2, tag: () => '逃亡夜・有人不想再換了',
    what: '外村有人說不想再換了、想走，傍晚到碼頭問船期；夜裡廢料場換下來的骨機關也上了殘弦自己往外走。沒有人攔誰，樓衛只提燈找那些殘件。', rumor: '三身國有人不想再換了，想搭船走' }
});
// 測試（ACT_FAST）時，照種子排到的事不上場，免得舊測試碰上大潮停船、火併堵橋；要看就用 REVT_FORCE，或 HWX_FORCE.live（照 bliz.js 的 bzLive）
const hwxLive = () => !window.ACT_FAST || !!window.REVT_FORCE || !!hwxForce('live');
const hwxOn = (id) => hwxLive() ? revtOn(id) : null;
// 這一次（ev.start）的狀態
function hwxEvSt(id, ev) {
  const s = hwxS(), e = ev || hwxOn(id); if (!e) return s.ev[id] || {};
  if (!s.ev[id] || s.ev[id].s !== e.start) s.ev[id] = { s: e.start, len: REVT[id].len };
  return s.ev[id];
}
// 剛結束、n 天以內的那一次：{ start, st（有插手才有） }
function hwxEvAfter(id, n) {
  const f = hwxForce(id + '_after'); if (f) return f;
  if (!hwxLive() || hwxOn(id)) return null; const R = REVT[id].region;
  for (let k = 1; k <= n; k++) { const e = revtAt(R, day() - k); if (e && e.id === id && e.end <= day()) { const st = S.hwx && S.hwx.ev[id]; return { start: e.start, st: st && st.s === e.start ? st : null }; } }
  return null;
}
// 找一格能放東西的地方：原格可以就原格
const hwxSpot = (x, y) => (passable(x, y) && !OB[K(x, y)] && !entAt(x, y) && !(P.x === x && P.y === y)) ? [x, y] : freeNear(x, y);
// 臨時的人：on 時沒有就放，off 時收（正在說話的不收）
function hwxCrew(ids, on) {
  for (const id of ids) {
    const e = S.ents.find(x => x.def === id);
    if (on && !e) { const m = mkNpc(DEF[id]); placeNear(m, DEF[id].pos[0], DEF[id].pos[1]); S.ents.push(m); }
    else if (e && !on && !(HEAD && HEAD.e === e) && !(PANEL && PANEL.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  }
}
// 一個選項面板
function hwxAsk(title, body, opts) {
  openPanel({ render() { return { title, body: `<p class="say">${body}</p><div class="row" style="flex-direction:column;align-items:stretch">${opts.map((o, i) => `<button class="opt" type="button" data-act="pick" data-arg="${i}"${o.dis ? ' disabled' : ''}>${o.label}${o.extra ? ` <small>${o.extra}</small>` : ''}</button>`).join('')}</div>` }; },
    on: { pick(a) { const o = opts[+a]; closePanel(); const r = o.fn(); if (r) UI.info(title, r); UI.refresh(); } } });
}
const hwxLoc = (o) => Object.assign({ skin: 1, pants: '#2e2a2c' }, o);

/* ==================== 黑水渡：兩家火併（3 天） ==================== */
const HWX_FEUD = { barri: [[40, 62], [41, 62], [66, 62], [67, 62]], box: [57, 60], help: 5, steal: 60, stealRep: -6, shut: 5, mute: 23 };
const HWX_FEUD_END = { hs: '黑水盟贏了', star: '天星贏了', peace: '說和了', stole: '貨被人摸走了' };
const hwxThug = (id, n, role, side, pos, look, lines) => ({ id, n, role, job: side === 'hs' ? 'miner' : 'trader', temper: 'hot', lvl: 5, per: 3, map: 'heishui', hwxSide: side, brave: 1, look, pos, sched: [[0, pos[0], pos[1], 1]], lines });
Object.assign(DEF, {
  hwx_fh1: hwxThug('hwx_fh1', '黑水盟的打手・大頭', '火併', 'hs', [44, 60], { head: 'band', hair: '#222', skin: 3, body: 'bare', pants: '#1a1a1a', hand: 'club' }, ['「那箱貨是我們先看見的。」', '「天星的人再往前一步試試。」', '「苦力頭說了，誰先動手誰請酒。」', '「我這根棍子，昨天才換的新。」']),
  hwx_fh2: hwxThug('hwx_fh2', '黑水盟的打手・阿蠻', '火併', 'hs', [43, 61], { head: 'bald', skin: 2, body: 'bare', pants: '#1a1a1a', hand: 'club' }, ['「盟裡說了，今天誰也別讓。」', '「站了一夜，腿都麻了。誰來替我？」', '「對面那個護船，上個月還跟我喝過酒。」', '「打起來別往水邊退，我不會游。」']),
  hwx_fs1: hwxThug('hwx_fs1', '天星的護船・丁四', '火併', 'star', [72, 60], { head: 'futou', hair: '#222', skin: 0, body: 'robe', cloth: '#3a5a9a', trim: '#f2d040', hand: 'sword' }, ['「貨單上寫的是天星。」', '「黑水盟那幫苦力，嗓門大而已。」', '「劍是拿來嚇人的，管事說別出鞘。」', '「封條撕了誰賠？你賠？」']),
  hwx_fs2: hwxThug('hwx_fs2', '天星的護船・瘦猴', '火併', 'star', [73, 61], { head: 'topknot', hair: '#222', skin: 1, body: 'robe', cloth: '#3a5a9a', trim: '#f2d040', hand: 'sword' }, ['「管事說了，等。」', '「等到天黑換班，我數著時辰。」', '「我南邊來的，不懂你們這兒的規矩。」', '「真打起來，我先護貨，不護人。」'])
});
const HWX_THUGS = ['hwx_fh1', 'hwx_fh2', 'hwx_fs1', 'hwx_fs2'];
// 說和：三輪，每輪一邊放一句話，挑一句傳過去（不能添油、不能壓人）；錯兩次就談崩
const HWX_MED = [
  { who: '苦力頭', say: '「這箱貨在我們棧橋上泡了三天，誰也沒來認。」', opts: ['「黑水盟說他們看了三天貨，辛苦了。」', '「黑水盟說貨是他們的，叫你們滾。」', '「黑水盟說你們連自己的貨都看不住。」'], ok: 0 },
  { who: '天星的管事', say: '「貨單上蓋的是天星的印，這是規矩。」', opts: ['「天星說你們不識字。」', '「天星手上有貨單，蓋了印。」', '「天星說規矩是他們定的。」'], ok: 1 },
  { who: '苦力頭', say: '「那就照規矩，看了三天貨，看貨的錢總要給吧。」', opts: ['「黑水盟說不給錢就砸了。」', '「黑水盟說算了。」', '「黑水盟說貨歸天星，看貨的工錢照算。」'], ok: 2 }
];
function hwxFeudSide(side) {
  const st = hwxEvSt('hwx_feud'); if (st.done) return '「已經了結了。」';
  st.done = side; passTime(120, {}); const other = side === 'hs' ? 'star' : 'hs';
  if (side === 'hs') hsRepAdd(HWX_FEUD.help, '火併時站黑水盟'); else facRep('star', HWX_FEUD.help, '火併時站天星');
  if (other === 'hs') hsRepAdd(-HWX_FEUD.help, '火併時站天星'); else facRep('star', -HWX_FEUD.help, '火併時站黑水盟');
  log(`你跟著${HWX_SIDE_N[side]}的人在棧橋上站了 2 小時。對面先撐不住，把人撤了；那箱貨抬進了${HWX_SIDE_N[side]}的棧。`, 'good');
  return side === 'hs' ? '「好！以後在碼頭上，你就是自己人。」' : '「天星記得幫過忙的人。」';
}
const HWX_SIDE_N = { hs: '黑水盟', star: '天星' };
function hwxMediate() {
  const st = hwxEvSt('hwx_feud'); if (st.done) return UI.info('那筆貨', '已經了結了。');
  if (st.med < 0) return UI.info('那筆貨', '兩邊都不肯再聽你說話了。');
  st.med = st.med || 0; st.bad = st.bad || 0; let msg = '';
  openPanel({ render() {
    const r = HWX_MED[st.med];
    return { title: '在中間傳話', body: `<p class="note">兩邊隔著那口箱子不說話，你在中間傳。挑一句帶過去——傳錯兩次就談崩。（第 ${st.med + 1}／3 輪，錯了 ${st.bad} 次）</p><p><b>${r.who}：</b>${r.say}</p>`
      + `<div class="row" style="flex-direction:column;align-items:stretch">${r.opts.map((o, i) => `<button class="opt" type="button" data-act="say" data-arg="${i}">${o}</button>`).join('')}</div>${msg ? `<p>${msg}</p>` : ''}` };
  }, on: { say(a) {
    const r = HWX_MED[st.med]; passTime(10, {});
    if (+a === r.ok) { st.med++; msg = '✓ 對面點了點頭。';
      if (st.med >= HWX_MED.length) { closePanel(); st.done = 'peace'; P.gold += 20; hsRepAdd(3, '說和火併'); facRep('star', 3, '說和火併'); log('兩邊照你傳的話了結了：貨歸天星，看貨的工錢照算。苦力頭塞給你 20 兩。', 'good'); UI.refresh(); UI.info('說和了', '苦力頭跟管事隔著箱子點了一下頭，各自把人撤了。棧橋上的路障當天就拆了。'); }
    } else { st.bad++; msg = '✗ 對面的臉沉下來了。';
      if (st.bad >= 2) { closePanel(); st.med = -1; log('話傳歪了，兩邊誰也不肯再聽你的。', 'warn'); UI.info('談崩了', '苦力頭一拳砸在箱子上：「別傳了！」'); }
    }
  } } });
}
function hwxSteal() {
  const st = hwxEvSt('hwx_feud'); if (st.done) return '';
  st.done = 'stole'; P.gold += HWX_FEUD.steal; addItem('hs2_pearl', 1); hsRepAdd(HWX_FEUD.stealRep, '摸走火併的貨'); facRep('star', HWX_FEUD.stealRep, '摸走火併的貨');
  for (const e of S.ents) if (HWX_THUGS.includes(e.def) && !e.dead) { e.st = 'h'; e.anger = 60; UI.emote(e, '!'); }
  log(`你趁兩邊對罵，撬開箱角摸走了一包：${HWX_FEUD.steal} 兩銀子、一顆黑珍珠。兩邊的打手一起回過頭來。`, 'bad');
  return '箱角撬開了。兩邊的人同時看見了你。';
}
Object.assign(ODEF[O.HWX_DISPUTE], {
  use() {
    const st = hwxEvSt('hwx_feud'); if (st.done) return UI.info('那筆貨', '箱子已經空了。');
    hwxAsk('那筆貨', '油布蓋著一口大箱，一邊貼著黑水的水紋，一邊貼著天星的金星。兩邊的人隔著它瞪眼。', [
      { label: '在中間傳話', extra: st.med < 0 ? '談崩了' : '三輪・錯兩次就崩', dis: st.med < 0, fn: () => { hwxMediate(); } },
      { label: '趁亂摸走一包', extra: '兩邊都會記恨', fn: hwxSteal },
      { label: '走開', fn: () => '' }]);
  },
  hint() { const st = hwxEvSt('hwx_feud'); return hwxHint('看那筆貨', st.done ? '了結了' : ''); }
});
ODEF[O.HWX_BARRI].hint = () => hwxHint('看路障', '兩家火併，棧橋堵了', true);
// 沒人管：照種子決定誰贏；輸的那邊之後幾天沒活給你
const hwxFeudWin = (a) => a.st && a.st.done ? a.st.done : (wr('hwx_feud', a.start, 0) < .5 ? 'hs' : 'star');
{ const J0 = hs2JobWhy; hs2JobWhy = function (side) {
  const a = hwxEvAfter('hwx_feud', HWX_FEUD.shut), w = a && hwxFeudWin(a);
  if (w && w !== 'peace' && w !== 'stole' && w !== side) return side === 'hs' ? '前幾天那場輸了，碼頭上這幾天沒活' : '棧裡的貨上回被黑水盟扣了，這幾天不出貨';
  if (hwxOn('hwx_feud') && !hwxEvSt('hwx_feud').done) return '兩家正在火併，今天沒人派活';
  return J0(side);
}; }
// 鬼市：火併那幾天 23 點就收；大潮第一天不開
{ const CT0 = canTrade; canTrade = function (e) {
  if (shopOf(e) === 'hs2_ghost') { if (hwxOn('hwx_tide') && hwxOn('hwx_tide').day === 1) return '「大潮，鬼市今晚不擺。」'; if (hwxOn('hwx_feud') && !hwxEvSt('hwx_feud').done && hour() >= HWX_FEUD.mute) return '「兩家在打，早點收。」'; }
  return CT0(e);
}; }
function hwxFeudSync() {
  if (CUR_MAP !== 'heishui') return; const e = hwxOn('hwx_feud'), st = e ? hwxEvSt('hwx_feud', e) : null, on = !!(e && !st.done);
  hwxObjs('feud', on ? [...HWX_FEUD.barri.map(([x, y]) => [x, y, O.HWX_BARRI]), [HWX_FEUD.box[0], HWX_FEUD.box[1], O.HWX_DISPUTE]] : null);
  // 偷了以後打手不收（還要找你算帳），其他了結就撤
  const stay = on || (e && st.done === 'stole' && S.ents.some(x => HWX_THUGS.includes(x.def) && x.st === 'h' && !x.dead));
  hwxCrew(HWX_THUGS, !!stay);
}

/* ==================== 黑水渡：大潮（2 天） ==================== */
const HWX_TIDE = { piers: [], crates: [[40, 64], [51, 65], [67, 63]], pay: 8, flot: [[10, 60, 2], [18, 66, 1], [26, 70, 1], [8, 74, 1], [30, 62, 1]], fade: [10, 13, 15, 17, 19] };
for (const x of [40, 41, 50, 51, 66, 67, 76, 77]) for (let y = 62; y <= 66; y++) HWX_TIDE.piers.push([x, y]);
let HWX_TK = false, HWX_TKG = null;
function hwxTideGround(redraw) {
  if (CUR_MAP !== 'heishui' || !HS2_GR0) return; const e = hwxOn('hwx_tide'), on = !!(e && e.day === 1);
  if (HWX_TKG === GR && HWX_TK === on) return; const was = HWX_TKG === GR && HWX_TK; HWX_TK = on; HWX_TKG = GR;
  if (!on && !was) return;
  for (const [x, y] of HWX_TIDE.piers) { const k = K(x, y); GR[k] = on ? G.SHALLOW : HS2_GR0[k]; }
  if (on) for (const k of HS2_FLOOD) GR[k] = G.SHALLOW;
  for (const c of [...GCACHE.keys()]) if (c.startsWith('heishui:')) GCACHE.delete(c);
  if (!on) { HS2_TK = null; hs2TideApply(redraw); } else if (redraw && GSEASON >= 0) { mapRedraw(); if (!P._away) log('大潮漫上來了，低棧橋整條泡在水裡。', 'warn'); }
}
{ const TA0 = hs2TideApply; hs2TideApply = function (redraw) { TA0(redraw); hwxTideGround(redraw); }; }
// 大潮第一天中午前不開船
{ const F0 = ferryWhy; ferryWhy = function () { const e = mapId() === 'heishui' && hwxOn('hwx_tide'); if (e && e.day === 1 && hour() < 12) return '大潮，午後才開船'; return F0(); }; }
Object.assign(ODEF[O.HWX_HCRATE], {
  use(x, y) {
    const st = hwxEvSt('hwx_tide'), i = HWX_TIDE.crates.findIndex(([a, b]) => a === x && b === y); if (i < 0) return;
    st.cr = (st.cr || 0) | (1 << i); passTime(20, {}); P.fat = Math.min(100, (P.fat || 0) + 4); P.gold += HWX_TIDE.pay;
    log(`你把泡水的貨扛上了碼頭（${HWX_TIDE.pay} 兩）。`, 'good');
    if (st.cr === 7) { hsRepAdd(2, '大潮搶貨'); log('三箱都搶上來了。苦力頭遠遠衝你點頭。', 'good'); }
    UI.refresh();
  },
  hint() { return hwxHint('扛上岸', HWX_TIDE.pay + ' 兩'); }
});
// 五處各撿得到什麼（照灘上的位置，不照畫）：大潮把水底的東西翻上來
const HWX_FLOT = [['hwx_oldpart', 1, '一節白漆的鐵件，像是從海那邊漂過來的'], ['hwx_eel', 1, '一條困在水窪裡的黑水鱔'], ['hs2_pearl', 1, '一顆黑珍珠，卡在破網裡'],
  ['hwx_puffer', 1, '一條擱在泥上、鼓成球的鼓氣魚'], ['hwx_caltrop', 3, '一把連根沖上來的水菱']];
Object.assign(ODEF[O.HWX_FLOT], {
  use(x, y) {
    const st = hwxEvSt('hwx_tide'), i = HWX_TIDE.flot.findIndex(([a, b]) => a === x && b === y); if (i < 0) return;
    st.fl = (st.fl || 0) | (1 << i); const [id, n, t] = HWX_FLOT[i]; addItem(id, n); passTime(5, {});
    log(`你在灘上撿到${t}。`, 'good'); UI.refresh();
  },
  hint() { return hwxHint('撿起來'); }
});
function hwxTideSync() {
  if (CUR_MAP !== 'heishui') return; const e = hwxOn('hwx_tide'), st = e ? hwxEvSt('hwx_tide', e) : null; hwxTideGround(1);
  hwxObjs('tide', e && e.day === 1 ? HWX_TIDE.crates.filter((_, i) => !((st.cr || 0) >> i & 1)).map(([x, y]) => [x, y, O.HWX_HCRATE]) : null);
  // 第二天：沖上灘的東西，越晚越少（被別人撿走）
  hwxObjs('flot', e && e.day === 2 ? HWX_TIDE.flot.filter((f, i) => !((st.fl || 0) >> i & 1) && hour() < HWX_TIDE.fade[i]).map(([x, y, v]) => [x, y, O.HWX_FLOT, v]) : null);
}
// 沒人搬：貨泡壞了，之後三天碼頭上的鋪子貴一成
const hwxTideLoss = () => { const a = hwxEvAfter('hwx_tide', 3); return !!(a && !(a.st && a.st.cr === 7)); };
PRICE_MULTS.push((e) => { const sh = shopOf(e); return sh && /^hs2_/.test(sh) && S && mapId() === 'heishui' && hwxTideLoss() ? 1.1 : 1; });

/* ==================== 奇肱國：機關失控（2 天） ==================== */
const HWX_HAY = { n: 4, every: 10, pay: 6, fix: 30, puz: [
  { g: ['M..T'], inv: { s: 1, '=': 1 }, want: [-1, 0] },
  { g: ['M.#', '..T'], inv: { L: 1, '=': 1 }, want: [-1, 1] },
  { g: ['M..', '#.#', '..T'], inv: { s: 2, L: 1 }, want: [1, 0] },
  { g: ['M.T'], inv: { s: 1 }, want: [1, 0] }], yard: [[56, 58], [60, 60]] };
let HWX_ROADS = null, HWX_ROADM = null;
function hwxRoads() {
  if (HWX_ROADM === ROAD && HWX_ROADS) return HWX_ROADS; HWX_ROADM = ROAD; HWX_ROADS = [];
  for (let y = 15; y < 62; y++) for (let x = 40; x < 100; x++) { const k = K(x, y); if (ROAD[k] && !OB[k] && passable(x, y)) HWX_ROADS.push([x, y]); }
  return HWX_ROADS;
}
let HWX_BOTAT = { key: '', at: [] };
function hwxBotSpots() {
  const slot = Math.floor(S.t / HWX_HAY.every), key = slot + ':' + day(); if (HWX_BOTAT.key === key && HWX_BOTAT.m === GR) return HWX_BOTAT.at;
  const R = hwxRoads(), at = []; if (!R.length) return at;
  for (let i = 0; i < HWX_HAY.n; i++) { const [x, y] = R[Math.floor(h2(i * 7 + 1, slot, 3770) * R.length)]; at.push(hwxSpot(x, y) || [x, y]); }
  HWX_BOTAT = { key, at, m: GR }; return at;
}
function hwxBotPanel(i) {
  const st = hwxEvSt('hwx_haywire'), C = HWX_HAY.puz[i]; let rows = C.g.slice(), res = '';
  const left = (p) => C.inv[p] - rows.join('').split(p).length + 1;
  const pic = (c) => c === 'M' ? `<img src="${icoURL('qg_spring')}" alt="" style="width:30px;image-rendering:pixelated">` : c === 'T' ? `<img src="${icoURL('hwx_cog')}" alt="" style="width:30px;image-rendering:pixelated">`
    : c === 's' ? `<img src="${icoURL('qg_gear')}" alt="" style="width:22px;image-rendering:pixelated">` : c === 'L' ? `<img src="${icoURL('qg_gear')}" alt="" style="width:38px;image-rendering:pixelated">`
    : c === '=' ? '<span style="display:inline-block;width:38px;height:8px;background:#b87a44;border:2px solid #2a2233;border-radius:3px"></span>' : '';
  const dir = (w) => (w[0] > 0 ? '順著轉' : '反著轉') + (w[1] > 0 ? '、快一倍' : w[1] < 0 ? '、慢一半' : '、一樣快');
  openPanel({ render() {
    const ok = res === 'ok';
    const grid = rows.map((r, y) => `<div style="display:flex;gap:4px;margin:2px 0">${[...r].map((c, x) => {
      const fix = c === 'M' || c === 'T' || c === '#', bg = c === '#' ? 'repeating-linear-gradient(45deg,#1a1620 0 6px,#2a2233 6px 12px)' : fix ? '#4a3a2a' : '#3a4448';
      return `<button type="button" data-act="cell" data-arg="${x},${y}"${fix || ok ? ' disabled' : ''} style="width:52px;height:52px;background:${bg};border:1px solid #6a5a4a;display:flex;align-items:center;justify-content:center">${pic(c)}</button>`;
    }).join('')}</div>`).join('');
    const parts = Object.keys(C.inv).map(p => `<b style="display:inline-block;margin:2px 4px;padding:1px 6px;border:1px solid #b87a44;border-radius:3px">${QG_PN[p]} 剩 ${left(p)}</b>`).join(' ');
    return { title: '亂走的木人', cls: 'wide', body: `<p class="say">木人胸口的蓋板掀開了。它的腳軸要<b>${dir(C.want)}</b>才走得直。零件全部用上。</p><p class="note">點空格換零件：空 → 小齒輪 → 大齒輪 → 連桿。齒輪咬齒輪反著轉，大帶小快一倍、小帶大慢一半；連桿照傳。</p>`
      + `<div style="display:flex;gap:18px;align-items:center"><div>${grid}</div><div>${parts}<p>${res ? (ok ? '✓ ' : '✗ ') + QG_PZR[res] : '左上是發條，右下是腳軸。'}</p></div></div>`
      + `<div class="row"><button class="opt" type="button" data-act="go"${ok ? ' disabled' : ''}>試轉</button> <button class="opt" type="button" data-act="clear"${ok ? ' disabled' : ''}>拆光重來</button></div>` };
  }, on: {
    cell(a) { const [x, y] = a.split(',').map(Number), c = rows[y][x], cyc = ['.', 's', 'L', '='];
      let j = cyc.indexOf(c); for (let n = 0; n < 4; n++) { j = (j + 1) % 4; const p = cyc[j]; if (p === '.' || left(p) > 0) break; }
      rows[y] = rows[y].slice(0, x) + cyc[j] + rows[y].slice(x + 1); res = ''; },
    clear() { rows = C.g.slice(); res = ''; },
    go() { res = qgEval(rows, C.want, C.inv); passTime(5, {});
      if (res === 'ok') { st.fix = (st.fix || 0) | (1 << i); P.gold += HWX_HAY.pay; facRep('tiangong', 1, '修好亂走的木人'); log(`木人站直了，歪著頭朝你點一下，自己走回家去。（${HWX_HAY.pay} 兩）`, 'good'); UI.refresh(); } }
  } });
}
Object.assign(ODEF[O.HWX_WBOT], {
  use(x, y) {
    if (!hwxOn('hwx_haywire')) return UI.info('壞掉的木人', '前幾天亂走的木人，發條斷了，擱在試機場等人收。');
    const i = hwxBotSpots().findIndex(([a, b]) => a === x && b === y); if (i < 0) return; hwxBotPanel(i % HWX_HAY.puz.length);
  },
  hint() { return hwxOn('hwx_haywire') ? hwxHint('修木人', HWX_HAY.pay + ' 兩') : hwxHint('看木人', '壞了', true); }
});
// 起因：肱文說柱子的主發條在打滑；帶一個發條去總閣大齒輪柱換上，事就停了
const hwxHayClue = () => { const st = hwxEvSt('hwx_haywire'); return st.clue && !st.done; };
function hwxHayFix() {
  const st = hwxEvSt('hwx_haywire');
  if (!countItem('qg_spring')) return '主發條鬆了一圈，在柱子裡嘩嘩地打滑。得帶一個發條來換。';
  takeItems('qg_spring', 1); st.done = 1; passTime(60, {}); P.gold += HWX_HAY.fix; facRep('tiangong', 5, '換了大齒輪柱的主發條');
  log(`你爬進柱子裡，把打滑的主發條換下來。全城的木人同時停了一下，又照原來的路走起來。閣主給了你 ${HWX_HAY.fix} 兩。`, 'good'); UI.refresh();
  return '大齒輪柱咔噠一聲，又照時報起時來。';
}
{ const U0 = ODEF[O.QG_TOWER].use, H0 = ODEF[O.QG_TOWER].hint;
  ODEF[O.QG_TOWER].use = function (x, y, k) { if (hwxOn('hwx_haywire') && hwxHayClue()) return UI.info('大齒輪柱', hwxHayFix()); return U0.call(this, x, y, k); };
  ODEF[O.QG_TOWER].hint = function (k) { if (hwxOn('hwx_haywire') && hwxHayClue()) return hwxHint('換主發條', countItem('qg_spring') ? '用掉一個發條' : '要一個發條'); return H0.call(this, k); }; }
// 驗貨的木人：失控那兩天攔人
{ const U0 = ODEF[O.QG_INSPECT].use; ODEF[O.QG_INSPECT].use = function (x, y, k) {
  if (hwxOn('hwx_haywire') && !hwxEvSt('hwx_haywire').done) return UI.info('驗貨的木人', '木人攔在路中間，鏡片喀喀對焦了半天，對的是你身後的天。\n它把你從頭到腳看了三遍，還是不讓過。旁邊的奇肱人聳聳肩：「它今天誰都不認得。」');
  return U0.call(this, x, y, k);
}; }
// 燈：一明一滅
{ const FX0 = MAPS.qigong.fx; MAPS.qigong.fx = function (now, x0, y0, x1, y1, na, post) {
  FX0(now, x0, y0, x1, y1, na, post);
  if (!post || !hwxOn('hwx_haywire') || hwxEvSt('hwx_haywire').done || na < .2) return;
  const f = Math.sin(now / 170) * Math.sin(now / 470 + 1.3); if (f < .55) return;
  R(vg, `rgba(8,6,20,${Math.min(.45, (f - .55) * na)})`, x0 * 16 - camx, y0 * 16 - camy, (x1 - x0 + 1) * 16, (y1 - y0 + 1) * 16);
}; }
function hwxHaySync() {
  if (CUR_MAP !== 'qigong') return; const e = hwxOn('hwx_haywire'), st = e ? hwxEvSt('hwx_haywire', e) : null;
  if (e && !st.done) hwxObjs('hay', hwxBotSpots().map(([x, y], i) => (st.fix || 0) >> i & 1 ? null : [x, y, O.HWX_WBOT, 0]).filter(Boolean));
  else { const a = hwxEvAfter('hwx_haywire', 5); hwxObjs('hay', a && !(a.st && a.st.done) ? HWX_HAY.yard.map(([x, y]) => [x, y, O.HWX_WBOT, 0]) : null); }
}

/* ==================== 三身國：逃亡夜（2 夜） ==================== */
// 廢料場裡換下來的骨機關殘件，殘弦沒放乾淨，夜裡自己往灘上走。樓衛要收回去回爐；外村的人想留著（那是他們身上換下來的舊東西）。
const HWX_FLEE = { hours: [20, 4], path: [[22, 47], [26, 52], [31, 57], [36, 62], [42, 66]], n: 3, back: 6, rag: 3 };
Object.assign(DEF, {
  hwx_lw1: { id: 'hwx_lw1', n: '樓衛九號', role: '提燈找東西的', job: 'drifter', temper: 'alert', lvl: 6, per: 5, map: 'sanshen', look: hwxLoc({ head: 'cap', hair: '#e8e8e0', body: 'robe', cloth: '#e8e6de', trim: '#8e96a0', hand: 'lantern' }),
    pos: [24, 49], sched: [[0, 24, 49, 2]], lines: ['「看見蓋著布在走的東西沒有？那是樓裡的。」', '「回爐的料，一件都不能少。」', '「燈別晃，會嚇著它們。」'] },
  hwx_lw2: { id: 'hwx_lw2', n: '樓衛十四號', role: '提燈找東西的', job: 'drifter', temper: 'quiet', lvl: 6, per: 5, map: 'sanshen', look: hwxLoc({ head: 'cap', hair: '#e8e8e0', body: 'robe', cloth: '#e8e6de', trim: '#8e96a0', hand: 'lantern' }),
    pos: [33, 58], sched: [[0, 33, 58, 2]], lines: ['「殘弦沒放乾淨，走到天亮就停了。」', '「別碰它們，交給我們。」', '「我值夜十年，它們從不回頭。」'] }
});
const hwxNight = () => { const h = hour(); return h >= HWX_FLEE.hours[0] || h < HWX_FLEE.hours[1]; };
// 每一件殘件現在走到哪：照夜裡過了多久沿路往灘上挪
function hwxRunAt(i) {
  const h = hour(), m = ((h + 24 - HWX_FLEE.hours[0]) % 24) * 60 + (S.t % 60), seg = Math.min(HWX_FLEE.path.length - 1, Math.floor(m / 90) + (i % 2));
  const [x, y] = HWX_FLEE.path[seg]; return [x + (i - 1) * 2, y + (i === 1 ? 1 : 0)];
}
let HWX_RUNS = { key: '', at: [] };
function hwxRunSpots() {
  const key = Math.floor(S.t / 30) + ':' + day(); if (HWX_RUNS.key === key && HWX_RUNS.m === GR) return HWX_RUNS.at;
  const at = []; for (let i = 0; i < HWX_FLEE.n; i++) { const [x, y] = hwxRunAt(i); at.push(hwxSpot(x, y) || [x, y]); }
  HWX_RUNS = { key, at, m: GR }; return at;
}
const HWX_RUN_T = ['布底下是一條換下來的白漆腿架，膝上的殘弦還在一鬆一緊，帶著它一步一步往海邊走。', '布底下是兩隻扣在一起的舊手架，指節喀噠喀噠地爬。上面刻著一個外村人的記號。', '布底下是一副舊的背架，彈簧撐著它站起來，又倒下去，又站起來。'];
Object.assign(ODEF[O.HWX_RUNNER], {
  use(x, y) {
    const e = hwxOn('hwx_flee'), i = hwxRunSpots().findIndex(([a, b]) => a === x && b === y); if (!e || i < 0) return;
    const st = hwxEvSt('hwx_flee', e), bit = 1 << (i + (e.day - 1) * 3);
    hwxAsk('蓋著布走的東西', HWX_RUN_T[i] + '<br>這是換骨樓廢料場裡換下來的東西。樓衛在找它；外村的人說，那是他們身上拆下來的，想自己留著。', [
      { label: '交給樓衛', extra: `${HWX_FLEE.back} 兩・換骨樓聲望 +2`, fn: () => { st.r = (st.r || 0) | bit; st.back = (st.back || 0) + 1; P.gold += HWX_FLEE.back; facRep('huangu', 2, '把走掉的殘件交回去'); log('你按住布，等樓衛提燈過來。他們把它裝進木箱，抬回廢料場。', 'sys'); return '「回爐的料，一件不少。」樓衛給了你幾兩。'; } },
      { label: '指它往外村走', extra: '外村記你的好・換骨樓聲望 −2', fn: () => { st.r = (st.r || 0) | bit; st.vil = (st.vil || 0) + 1; hwxS().wc++; facRep('huangu', -2, '放走廢料場的殘件'); log('你把它掉了個頭，朝外村的方向推了一把。它晃晃悠悠地走進黑裡。', 'sys'); return '天亮前，外村長屋的門口多了一件蓋著白布的東西。'; } },
      { label: '不管它', fn: () => '' }]);
  },
  hint() { return hwxHint('掀開布看'); }
});
function hwxFleeSync() {
  if (CUR_MAP !== 'sanshen') return; const e = hwxOn('hwx_flee'), night = !!(e && hwxNight());
  const st = e ? hwxEvSt('hwx_flee', e) : null;
  hwxObjs('flee', night ? hwxRunSpots().map(([x, y], i) => (st.r || 0) >> (i + (e.day - 1) * 3) & 1 ? null : [x, y, O.HWX_RUNNER, i % 2]).filter(Boolean) : null);
  hwxCrew(['hwx_lw1', 'hwx_lw2'], night);
  // 沒人管的：白天街角留下蓋過它們的白布（兩夜裡沒處理完的，之後三天）
  const a = e && !night && e.day === 2 ? { start: e.start, st } : hwxEvAfter('hwx_flee', HWX_FLEE.rag), s2 = a && a.st, n = a ? 2 * HWX_FLEE.n - hwxBits(s2 && s2.r) : 0;
  hwxObjs('rag', n > 0 && !night ? hwxRagSpots().slice(0, n).map(([x, y]) => [x, y, O.HWX_RAG]) : null);
}
let HWX_RAGS = null;
function hwxRagSpots() {   // 白布落在殘件走過的路邊：第一次要用時找好空格，之後不動
  if (HWX_RAGS && HWX_RAGS.m === GR) return HWX_RAGS.at;
  const at = HWX_FLEE.path.map(([x, y]) => hwxSpot(x + 1, y - 1)).filter(Boolean); HWX_RAGS = { m: GR, at }; return at;
}
const hwxBits = (v) => { let n = 0; v = v || 0; while (v) { n += v & 1; v >>= 1; } return n; };
// 樓主、老鍾說的話
{ const TL0 = talkLine; talkLine = function (e) {
  if (e && S && S.hwx) {
    const fl = S.hwx.ev.hwx_flee, hay = hwxEvAfter('hwx_haywire', 5);
    if (e.def === 'ss3_old' && fl && fl.vil && hwxTR() < .5) return '「長屋門口那件……是我的舊腿。走了這麼遠回來。」他把白布掀開一角，又蓋上。';
    if (e.def === 'ss3_lord' && fl && fl.back && hwxTR() < .3) return '「廢料場的料，一件都不能流出去。謝謝你。」';
    if (e.def === 'qg_boss' && hay && !(hay.st && hay.st.done) && hwxTR() < .6) return hwxTP(['「柱子的主發條，換下來一看，是斷的。斷了兩天，全城跟著亂。」', '「試機場那兩個壞木人，誰有空誰收。」']);
    if (e.def === 'qg_plan' && hwxOn('hwx_haywire') && !hwxEvSt('hwx_haywire').done) { hwxEvSt('hwx_haywire').clue = 1; return '「木人亂走，燈一明一滅——不是木人的毛病，是總閣大齒輪柱的主發條在打滑。誰帶個發條去換一下就好了。」'; }
    if (HWX_THUGS.includes(e.def) && hwxEvSt('hwx_feud').done === 'stole') return '「就是你！」';
    const post = hwxPostLine(e.def); if (post && hwxTR() < .5) return post;
  }
  return TL0(e);
}; }
/* ---------- 事情裡的人站到哪（festAnchor 回 [0, x, y, 走動範圍]） ---------- */
// 火併：馬小雀、蕭阿拴、巢長生站黑水那頭，尉遲渡岸站天星那頭；大潮第一天：甄綺羅的魚攤搬上大街，巢長生在泡水的貨邊吆喝；
// 機關失控：肱鐵守在亂走的木人那條街；逃亡夜兩天的傍晚：老鍾到碼頭問船錢，啞姑跟在後頭
const HWX_PIN = {
  hwx_feud: { hs2_thug: [42, 59], hs2_gate: [46, 61], hs2_porter: [47, 59], hs2_star: [70, 59] },
  hwx_tide: { hs2_fish: [60, 40], hs2_porter: [51, 62] },
  hwx_haywire: { qg_test: [80, 37] },
  hwx_flee: { ss3_old: [57, 9], ss3_mute: [59, 10] }
};
const HWX_PIN_MAP = { hwx_feud: 'heishui', hwx_tide: 'heishui', hwx_haywire: 'qigong', hwx_flee: 'sanshen' };
function hwxAnchor(d) {
  if (!S || !d) return null;
  for (const id in HWX_PIN) {
    const p = HWX_PIN[id][d.id]; if (!p || CUR_MAP !== HWX_PIN_MAP[id]) continue; const e = hwxOn(id); if (!e) continue;
    if (id === 'hwx_feud' && hwxEvSt(id, e).done) continue;
    if (id === 'hwx_tide' && e.day !== 1) continue;
    if (id === 'hwx_haywire' && hwxEvSt(id, e).done) continue;
    if (id === 'hwx_flee' && !(hour() >= 16 && hour() < 20)) continue;
    return [0, p[0], p[1], 1];
  }
  return null;
}
{ const FA0 = festAnchor; festAnchor = function (d) { return hwxAnchor(d) || FA0(d); }; }
// 老鍾在碼頭：陪他坐一會（不勸、不攔、不付錢——他自己決定）
Object.assign(HB, { hwx_sit: ['ui_talk', '陪他坐'] });
WK_TALK.push((e) => e.def === 'ss3_old' && CUR_MAP === 'sanshen' && hwxAnchor(DEF.ss3_old) && mdist(e, { x: 57, y: 9 }) <= 3 ? [{ act: 'hwx_sit', label: '陪他坐一會', extra: '1 小時', dis: !!hwxEvSt('hwx_flee').sat }] : []);
WK_ON.hwx_sit = function () {
  const st = hwxEvSt('hwx_flee'); st.sat = 1; passTime(60, {});
  log('你在碼頭的纜樁邊陪老鍾坐了 1 小時。韓不留說船錢四十兩，問他走不走；他數了三遍錢，又忘了數到哪。天黑了，他自己站起來，回外村去了。', 'sys');
  this.line = '「船上的人……都一個樣子。我想看清楚自己是哪一個，再走。今天先不走。」';
};
// 事後的話：照結果說（火併三天、大潮三天、機關失控五天、逃亡夜三天內）
function hwxPostLine(d) {
  const fd = hwxEvAfter('hwx_feud', 3), w = fd && hwxFeudWin(fd);
  if (w) {
    const L = { hs2_porter: { hs: '「那箱貨進了我們的棧！今晚杜家酒肆，我請。」', star: '「輸了就輸了，下回貨單我也抄三份。」', peace: '「看貨的工錢拿到了。說和……也不壞。」', stole: '「貨讓人摸了，兩家都丟臉。誰幹的我記著。」' },
      hs2_star: { hs: '「照規矩，貨單在我們手上。……規矩輸給了拳頭。」', star: '「照規矩辦，貨進了天星的棧。」', peace: '「工錢照算，貨歸天星。這才叫規矩。」', stole: '「封條撕了，貨少了一包。這筆記在帳上。」' },
      hs2_thug: { hs: '「我站在最前面！……真的，你問蕭大哥。」', star: '「我沒退。是大家一起退的。」', peace: '「沒打起來。……我其實鬆了口氣。」', stole: '「那天有人趁亂摸了貨，我差點被當成賊。」' },
      hs2_wine: { hs: '「押黑水的都醉了三天，酒帳一筆沒還。」', star: '「押天星的贏了，喝的是我的酒。」', peace: '「押說和的那個賭鬼，一賠五，發了。」', stole: '「兩家都輸了，就我這酒肆贏。」' } }[d];
    if (L && L[w]) return L[w];
  }
  const td = hwxEvAfter('hwx_tide', 3);
  if (td) { const all = !!(td.st && td.st.cr === 7);
    if (d === 'hs2_porter') return all ? '「大潮那天你扛的三箱，盟裡一文都沒扣我。」' : '「大潮泡壞了三箱，盟裡扣了我工錢。他娘的。」';
    if (d === 'hs2_fish') return all ? '「潮退了，攤子搬回來了。灘上撿的鱔，好賣。」' : '「碼頭的貨泡壞了，這幾天什麼都貴一成。」'; }
  const hy = hwxEvAfter('hwx_haywire', 5);
  if (hy) { const ok = !!(hy.st && hy.st.done);
    if (d === 'qg_test') return ok ? '「柱子的主發條是你換的？好手，合榫。」' : '「柱子到現在還慢半拍。壞木人堆在試機場等我修。」';
    if (d === 'qg_scribe') return ok ? '「據肱文說，換發條的是個外人。我照記了。」' : '「這回失控，到今天還沒人去換發條。照記。」'; }
  const fl = hwxEvAfter('hwx_flee', 3);
  if (fl) { const sat = !!(fl.st && fl.st.sat);
    if (d === 'ss3_old') return sat ? '「那晚你陪我坐著。我沒走。……我記得這件事，很難得。」' : '「我那晚去了碼頭？……韓船老大說我去了。」';
    if (d === 'ss3_boat') return sat ? '「那老頭數了三遍船錢，自己走回去了。我沒催。」' : '「想走的人問了船期，又不來了。我照樣開船。」';
    if (d === 'ss3_check') return '「那兩夜出島的，簿子上一筆一筆都記著。留下的，也記著。」'; }
  return null;
}
// 頭上按鈕：苦力頭、天星管事那裡站隊
Object.assign(HB, { hwx_side: ['hs2_ic_cargo', '站這一邊'] });
WK_TALK.push((e) => {
  const d = e.def; if ((d !== 'hs2_porter' && d !== 'hs2_star') || !hwxOn('hwx_feud')) return [];
  const st = hwxEvSt('hwx_feud'); return [{ act: 'hwx_side', label: d === 'hs2_porter' ? '幫黑水盟撐場' : '幫天星撐場', extra: st.done ? HWX_FEUD_END[st.done] : `2 小時・聲望 +${HWX_FEUD.help}／對面 −${HWX_FEUD.help}`, dis: !!st.done }];
});
WK_ON.hwx_side = function (e) { this.line = hwxFeudSide(e.def === 'hs2_porter' ? 'hs' : 'star'); };

/* ==================== 路遇（各一次） ==================== */
DEF.hwx_epass = { id: 'hwx_epass', n: '錯過船的客人', role: '路遇', job: 'trader', temper: 'mild', lvl: 2, per: 2, map: 'heishui', look: { head: 'futou', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#7a6a5a', hand: 'bundle' }, pos: [0, 0], sched: [], lines: ['「船走了，我的包還在船上。」', '「明天那班船幾點來？你知道嗎？」', '「我在這兒一個人都不認識。」'] };
DEF.hwx_esame = { id: 'hwx_esame', n: '外村的人', role: '路遇', job: 'drifter', temper: 'quiet', lvl: 2, per: 2, map: 'sanshen', look: hwxLoc({ head: 'wild', hair: '#a8a8a0', body: 'robe', cloth: '#d0d0c8', build: 'thin' }), pos: [0, 0], sched: [], lines: ['「……」', '「今天的我，跟昨天一樣嗎？」', '「你記得我嗎？……記得就好。」'] };
Object.assign(ITEMS, {
  hwx_shoes: { n: '自己走的鞋', t: 'armor', v: 25, w: 1, slot: 'boots', armor: 1, ac: 'light', ic: 'hwx_shoes', desc: '奇肱國路邊買的：鞋跟裡藏一根小發條，上了弦會自己往前邁半步。穿著走路省一點力，停下來時要記得踩住。' }
});
const HWX_ENC = {
  ghost: { map: 'heishui', v: 3, n: '鬼市的散攤', when: () => hour() >= 20 || hour() < 2, near: [26, 16],
    go: () => hwxAsk('鬼市的散攤', '一個不出聲的人蹲在地上，面前一塊黑布，布上只擺一樣東西：一個發條小人，上了弦會朝你鞠躬。他伸出三根手指，又加兩根。', [
      { label: '買下', extra: '15 兩', dis: P.gold < 15, fn: () => { P.gold -= 15; addItem('hwx_trinket', 1); hwxEncDone('ghost'); return '他收了錢，把布一捲，人就不見了。'; } },
      { label: '不買', fn: () => { hwxEncDone('ghost'); return '他點點頭，好像早知道。'; } }]) },
  pass: { map: 'heishui', npc: 'hwx_epass', n: '錯過船的客人', near: [56, 58],
    go: (e) => hwxAsk('錯過船的客人', '一個拎著小包袱的客人坐在纜樁上：「船走了，我的箱子還在船上。今晚的飯錢……能不能先借我五兩？明天下一班船來了就還你。」', [
      { label: '借他五兩', dis: P.gold < 5, fn: () => { P.gold -= 5; lawDeed('alms', true); addItem('hs2_dried', 2); hwxEncDone('pass', e); return '他千恩萬謝，硬塞給你兩條魚乾：「船上帶的，抵個利錢。」'; } },
      { label: '指他去鬼市問問', fn: () => { hwxEncDone('pass', e); return '「鬼市？……好，我去看看。」'; } }]) },
  chick: { map: 'qigong', v: 0, n: '跑掉的發條雞', near: [70, 46],
    go: () => hwxAsk('跑掉的發條雞', '一隻銅冠的發條雞在路上橫衝直撞，後面一個奇肱小孩追得滿頭汗。', [
      { label: '追上去', extra: '半小時', fn: () => { passTime(30, {}); P.fat = Math.min(100, (P.fat || 0) + 6);
        if (wr('hwx_chick', day(), 0) < .6 || hwxForce('chick')) { P.gold += 6; addItem('qg_gear', 1); lawDeed('return_item', true); hwxEncDone('chick'); return '你在巷尾把它按住了。小孩給了你一個齒輪，又跑回家去拿錢，回來塞給你 6 兩。'; }
        hwxEncDone('chick'); return '它鑽進水溝，從另一頭跑走了。小孩嘆了口氣：「它跑完會自己回家。」'; } },
      { label: '算了', fn: () => { hwxEncDone('chick'); return '雞跟小孩一前一後消失在街角。'; } }]) },
  shoes: { map: 'qigong', v: 1, n: '賣自己走的鞋', near: [74, 50],
    go: () => hwxAsk('賣自己走的鞋', '路邊擺著兩雙鞋，自己一下一下地踏步。攤主說：「自己走的鞋！上了弦，走路省一半力。二十五兩。」', [
      { label: '買一雙', extra: '25 兩', dis: P.gold < 25, fn: () => { P.gold -= 25; addItem('hwx_shoes', 1); hwxEncDone('shoes'); return '鞋在你手上還在踏步。'; } },
      { label: '看看就好', fn: () => { hwxEncDone('shoes'); return '攤主把鞋收起來，鞋還在踏。'; } }]) },
  same: { map: 'sanshen', npc: 'hwx_esame', n: '「我今天看起來一樣嗎？」', near: [88, 38],
    go: (e) => hwxAsk('外村的人', '一個外村的人攔住你，把臉轉向光：「你看我，今天看起來，跟昨天一樣嗎？」', [
      { label: '「一樣。」', fn: () => { hwxS().wc++; hwxEncDone('same', e); return '他鬆了一口氣：「那就好。」'; } },
      { label: '「不太一樣。」', fn: () => { hwxEncDone('same', e); return '他摸了摸自己的臉，點點頭：「我也覺得。」他走了，走得很慢。'; } },
      { label: '「我昨天沒見過你。」', fn: () => { hwxEncDone('same', e); return '他愣了一下，笑了：「對，對。那今天記住。」'; } }]) },
  hand: { map: 'heishui', v: 2, n: '沙裡的手', near: [16, 62],
    go: () => hwxAsk('沙裡的手', '黑灘上露出一隻手。你蹲下去看——是木頭的，關節是銅的，漆被海水泡白了。大概是從海那邊漂過來的義肢。', [
      { label: '挖出來', fn: () => { passTime(10, {}); addItem('hwx_oldpart', 1); hwxEncDone('hand'); return '你把它挖出來，擦乾淨。三身國的肢娘也許認得這是誰的手藝。'; } },
      { label: '埋回去', fn: () => { hwxEncDone('hand'); return '你把沙推回去，蓋住了。'; } }]) }
};
const hwxEncS = () => { const s = hwxS(); if (!s.enc.done) s.enc.done = {}; return s.enc; };
function hwxEncDone(id, e) { const s = hwxEncS(); s.done[id] = day(); s.cur = null; if (e && !e.dead) { const i = S.ents.indexOf(e); if (i >= 0) S.ents.splice(i, 1); } hwxObjs('enc', null); UI.refresh(); }
// 每天第一次踏上這三張圖時擲一次：三成機會遇到一件還沒遇過的
function hwxEncRoll() {
  const m = mapId(); if (!['heishui', 'qigong', 'sanshen'].includes(m)) return; const s = hwxEncS(), f = hwxForce('enc');
  if (s.cur && s.cur.d === day()) return; if (!f && (s.d === day() + ':' + m || !hwxLive())) return; s.d = day() + ':' + m;
  const ok = Object.keys(HWX_ENC).filter(id => HWX_ENC[id].map === m && !s.done[id] && (!HWX_ENC[id].when || HWX_ENC[id].when()) && (!f || f === id));
  if (!ok.length || (!f && wr('hwx_enc:' + m, day(), 0) > .3)) return;
  const id = ok[Math.floor(wr('hwx_enc:' + m, day(), 1) * ok.length)], E = HWX_ENC[id], [x, y] = E.near, at = hwxSpot(x, y) || [x, y];
  s.cur = { id, d: day(), x: at[0], y: at[1] };
  if (E.npc) { const n = mkNpc(DEF[E.npc]); placeNear(n, at[0], at[1]); n.hwxEnc = id; S.ents.push(n); s.cur.x = n.x; s.cur.y = n.y; }
  if (window.HWX_FORCE) delete window.HWX_FORCE.enc;
}
function hwxEncSync() {
  const s = S.hwx && S.hwx.enc, c = s && s.cur, E = c && HWX_ENC[c.id];
  const here = !!(E && c.d === day() && E.map === CUR_MAP && !s.done[c.id]);
  hwxObjs('enc', here && E.v !== undefined ? [[c.x, c.y, O.HWX_ENC, E.v]] : null);
  for (const id of ['hwx_epass', 'hwx_esame']) { const e = S.ents.find(x => x.def === id); if (e && !(here && E.npc === id) && !(HEAD && HEAD.e === e) && !(PANEL && PANEL.e === e)) S.ents.splice(S.ents.indexOf(e), 1); }
}
Object.assign(ODEF[O.HWX_ENC], {
  use() { const c = S.hwx && S.hwx.enc.cur; if (c && HWX_ENC[c.id]) HWX_ENC[c.id].go(); },
  hint() { const c = S.hwx && S.hwx.enc.cur; return hwxHint('看看', c && HWX_ENC[c.id] ? HWX_ENC[c.id].n : ''); }
});
Object.assign(HB, { hwx_enc: ['hwx_trinket', '聽他說'] });
WK_TALK.push((e) => (e.def === 'hwx_epass' || e.def === 'hwx_esame') ? [{ act: 'hwx_enc', label: '聽他說', extra: '' }] : []);
WK_ON.hwx_enc = function (e) { headClose(); HWX_ENC[e.def === 'hwx_epass' ? 'pass' : 'same'].go(e); };
{ const MS0 = mapStepped; mapStepped = function (...a) { const r = MS0.apply(this, a); if (S && P && !P._away) hwxEncRoll(); return r; }; }

/* ---------- 每格畫面 ---------- */
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P || !OB) return; hwxFeudSync(); hwxTideSync(); hwxHaySync(); hwxFleeSync(); hwxEncSync(); }; }

/* ---------- 說明 ---------- */
hwxHelp('黑水渡', [
  ['兩家火併・大潮（事）', '火併：替一邊撐場、傳話說和或趁亂摸貨；不管，輸家幾天沒活。大潮：棧橋淹、上午停船，扛泡水的貨'],
]);
hwxHelp('奇肱國', [['機關失控（事）', '兩天：修亂走的木人（齒輪題）；問肱文起因，帶發條去總閣大齒輪柱換上就停']]);
hwxHelp('三身國', [['路遇', '黑水渡、奇肱國、三身國每天三成機會遇到一件小事，各一次'], ['逃亡夜（事）', '兩夜：廢料場換下的骨機關殘件蓋著布往灘上走。交給樓衛，或指它往外村']]);
