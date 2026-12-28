'use strict';
/* V2-FD 白虎軍：渡陰關關樓的守關老卒、灰窯鎮衙的里正頭上「投白虎軍」。民伕→營兵→伍長→什長，軍餉、當值、期滿、擅離、逃兵用 mil.js 那一套（S.mil.wr、f: 'wl'）。
 * 點卯在關樓前（守關兵早上真的排在那裡）；三種軍令都在地圖上做：守稅卡（東門外，過路人一個一個走來）、緝私（帶兩個兵夜裡堵私鹽道口或後巷）、抓逃兵（真的有一個人躲著）。
 * 抓丁：在渡陰關、灰窯鎮被盤查時兵要拉你走（包 UI.arrest、duyin.js taxStop）；鬼市突查在役時由你帶隊（包 raidStart）。
 * 數字照舊版 js/mil_data.js（MIL.CHECK、AUDIT、SMUGGLE、CONSCRIPT、OP_REP、ROUTES.warlord、LAW.DEEDS mil_*），第二版沒載那支檔，這裡照抄。物件 420–421；畫在 art_bh.js。 */
Object.assign(O, { TAXBOX: 420, BHFLAG: 421 });
ODEF[O.TAXBOX] = { n: '稅箱', b: true, s: false, l: 0, t: '包了鐵皮的木箱，箱蓋上一道縫，貼著白虎軍的封條。' };
ODEF[O.BHFLAG] = { n: '白虎旗', b: true, s: false, l: 0, t: '黑底白虎的軍旗，插在關樓前。點卯的隊伍就排在旗下。' };
const BH = {
  CHECK: { hours: 4, n: [4, 6], searchH: 0.5, rate: 0.2, extort: 0.35, quota: 50, mid: 0.6, fine: 0.5, bribe: [5, 20], pReport: 0.12, skim: 0.3, seasonTax: 300, P: -0.3,
    tell: { a: 0.3, k: 0.01, hi: 0.9 }, est: { a: 0.5, k: 0.008, lo: 0.1 }, O: 1,
    who: { merchant: ['行商', 3, [50, 110], 0.15, [20, 50]], escort: ['鏢師', 1, [100, 200], 0.1, [30, 60]], refugee: ['難民', 2, [0, 10]], herbal: ['藥農', 2, [20, 50]],
      salt: ['私鹽販', 1.5, [30, 60], 1, [60, 100]], fugitive: ['可疑的人', 0.5, [10, 30]] } },
  SMUGGLE: { bribe: [15, 25], seize: 30 }, BUYOUT: 80, OP_REP: { smuggle: 2, catch: 2 },
  EMB: { p: 0.6, w: 50 }, CW_DAYS: 10   // 倒賣軍需被抓：通緝 +50（規格）；查出率照舊版 EMB.audit。抓來的民伕：十日內交一件軍令（舊版 CONSCRIPT_NOLEAVE）
};
// 測試開關：window.BH_TEST = { tv: [過路人…]（照順序來，欄位同 bhTraveller）, report: 0／1（同袍檢舉）, emb: 0／1（倒賣被查）, audit: 0／1（對帳查出） }
const bhT = (k, p) => { const T = window.BH_TEST; return T && T[k] !== undefined ? !!T[k] : rnd() < p; };
const BH_OPS = {
  tax: ['守稅卡', '到渡陰關東門外的稅卡站一班 4 小時：過路人一個一個走過來，照章抽稅、搜身、收錢放行或放行。一班定額 50 兩。'],
  smuggle: ['緝私', '夜裡（20:00–04:00）帶兩個兵去堵私鹽道口或後巷，等背著封貨的人撞上來。營兵起。'],
  catch: ['抓逃兵', '名冊上有個逃兵躲在關內外。找到他——他看見你會跑——追上去。營兵起。']
};
const BH_POST = [38, 38], BH_STOP = [39, 38], BH_BOX = [38, 37], BH_IN = [27, 38];   // 稅卡：你站的格、過路人停的格、稅箱、過了關往哪走
const BH_FORM = [[9, 38], [10, 38], [11, 38], [12, 38], [9, 39], [10, 39]], BH_SLOT = [11, 39], BH_WU = [14, 38], BH_BANNER = [13, 37], BH_BARRACK = [18, 27];
const BH_SMUG = [[39, 61, '私鹽道口'], [31, 58, '後巷']];
const BH_HIDE = [[10, 23, '難民棚'], [64, 33, '驛站的斷牆後頭'], [92, 44, '官道邊的荒坡']];
Object.assign(CHARGE, { mil_emb: { wang: BH.EMB.w } }); CHARGE_N.mil_emb = '倒賣軍需';
Object.assign(DEED, { mil_bribe: { cls: 'evil', base: 2 }, mil_skim: { cls: 'evil', base: 8 }, mil_mercy: { cls: 'good_light', base: 0.25 }, mil_free: { cls: 'good_light', base: 0.25 },
  mil_harass: { cls: 'evil', base: 2 * tFactor('weak') } });   // 刁難難民：舊版 tmul 對象是弱者（第二版 victimTag 只認孩子，這裡直接乘）
Object.assign(DEED_N, { mil_bribe: '收錢放行', mil_skim: '剋扣稅銀', mil_mercy: '放走逃難的人', mil_free: '放走逃兵', mil_harass: '刁難難民' });
MARKS.guan = { n: '官物', by: ['dy_smith'], c: 'steal' };

/* ---------- 勢力：白虎軍（舊版 FACTIONS.warlord 叫鎮西將軍府，這裡換成軍的名字放進勢力面板） ---------- */
FAC.warlord = Object.assign({}, FAC.warlord, { name: '白虎軍', ic: 'f_bh', how: '守稅卡（上評 +3）、緝私、抓逃兵' });
FAC_IDS.push('warlord'); FAC_COL.warlord = '#dfe6ee';
FAC_PERK.warlord = [[10, 'w_spear', '營兵', '可以入伍當營兵：軍餉每 10 日 20 兩、發短刃木盾皮甲、渡陰關軍械坊九折。'], [25, 'w_blade', '伍長', '查貨拿過一次上評就能升伍長：軍餉 30 兩、八五折、可換長刀或長槍。'], [45, 'ui_coin', '什長', '一期內稅卡收足 300 兩就能升什長：軍餉 45 兩、八折、發鐵盔。']];
FAC_HOW.warlord = [['ui_coin', '守稅卡 +1～3'], ['salt', '緝私 +2'], ['dogtag', '抓逃兵 +2']];

/* ---------- 人：點卯的守關兵、白虎伍長、緝私帶的兵、過路人、逃兵 ---------- */
const BH_LOOK = (skin, o) => Object.assign({ head: 'helmet', hair: '#333', body: 'armor', cloth: '#9aa2ae', skin }, o);
(function () {
  const L = (lvl, per, o) => Object.assign({ lvl, per, map: 'guandao', bh: 1 }, o);
  const sold = (id, role, temper, o) => Object.assign({ id, n: NPC_GEN.nameOf(id, 'soldier', 'm'), role, job: 'soldier', temper, lines: NPC_GEN.folkLines('soldier', temper) }, o);
  BH_FORM.forEach(([x, y], i) => { DEF['bh_r' + (i + 1)] = sold('bh_r' + (i + 1), '白虎營兵', ['alert', 'hot', 'quiet', 'frank', 'alert', 'quiet'][i], L(7, 4, { look: BH_LOOK(i % 4), pos: [x, y], sched: [[5, x, y, 0], [8, ...BH_BARRACK, 0]], bhr: 1 })); });
  DEF.bh_wu = sold('bh_wu', '白虎軍伍長', 'alert', L(10, 6, { look: BH_LOOK(2, { head: 'beard', hair: '#4a4038', trim: '#e8ecf2' }), pos: BH_WU, sched: [[5, ...BH_WU, 0], [8, ...BH_BARRACK, 0]], bhr: 1, lines: ['「站直了！白虎軍的兵，腰桿是直的。」', '「點卯不到，罰餉一旬。」'] }));
  for (const i of [1, 2]) DEF['bh_m' + i] = sold('bh_m' + i, '白虎營兵', i === 1 ? 'hot' : 'quiet', L(8, 5, { look: BH_LOOK(i), pos: BH_BARRACK, sched: [[0, ...BH_BARRACK, 0]], brave: 1, lines: ['「軍爺，您走前頭。」', '「鹽驢子都走這條道，錯不了。」'] }));
  const tv = { merchant: { head: 'hat', hair: '#3a3028', body: 'tunic', cloth: '#2f5a6a', hat: '#a8955c', pants: '#3a3540' }, escort: { head: 'short', hair: '#222', body: 'armor', cloth: '#6a4a2a' },
    refugee: { head: 'bun', hair: '#4a4038', body: 'dress', cloth: '#6a5a4a' }, herbal: { head: 'hat', hair: '#555', body: 'apron', cloth: '#5d6a3a', hat: '#8a7a52' },
    salt: { head: 'hood', hair: '#333', body: 'tunic', cloth: '#5a5048', pants: '#3a3540' }, fugitive: { head: 'hood', hair: '#222', body: 'robe', cloth: '#3a3a44' } };
  Object.keys(tv).forEach((k, i) => { DEF['bh_tv_' + k] = { id: 'bh_tv_' + k, n: BH.CHECK.who[k][0], role: '過關的' + BH.CHECK.who[k][0], job: 'drifter', temper: 'quiet', lvl: 3, per: 3, map: 'guandao', bhtv: k, look: Object.assign({ skin: i % 4 }, tv[k]), pos: BH_STOP, sched: [[0, ...BH_STOP, 0]], lines: ['「軍爺，貨單在這兒。」'] }; });
  DEF.bh_salt = { id: 'bh_salt', n: '挑鹽的', role: '背著封貨的人', job: 'drifter', temper: 'timid', lvl: 4, per: 4, map: 'guandao', bhsalt: 1, pack: 1, look: { head: 'hood', hair: '#2a2420', skin: 2, body: 'tunic', cloth: '#4a4038', pants: '#2a2622' }, pos: [39, 63], sched: [[0, 39, 63, 0]], lines: ['「軍爺，行個方便。」'] };
  const des = [['short', '#3a3028', 1, '左臉一道疤'], ['beard', '#2a2420', 3, '一臉絡腮鬍'], ['bald', '#777', 0, '剃了光頭、缺一顆門牙']];
  des.forEach(([head, hair, skin, mark], i) => { DEF['bh_des' + i] = { id: 'bh_des' + i, n: NPC_GEN.nameOf('bh_des' + i, 'soldier', 'm'), role: '白虎軍的逃兵', job: 'soldier', temper: 'timid', lvl: 6, per: 6, map: 'guandao', bhdes: 1, mark, look: { head, hair, skin, body: 'tunic', cloth: '#7a7e88', pants: '#3a3540' }, pos: BH_HIDE[i], sched: [[0, ...BH_HIDE[i], 0]], lines: ['「別、別抓我……」'] }; });
})();
for (const id in DEF) if (/^bh_/.test(id)) AFF_GIFT[id] = GIFT_JOB[DEF[id].job] || GIFT_JOB.drifter;
const bhWho = (id) => S.ents.find(e => e.def === id && !e.dead);
const bhDrop = (pred) => { for (let i = S.ents.length - 1; i >= 0; i--) if (pred(S.ents[i])) S.ents.splice(i, 1); };
const bhSpawn = (id, x, y) => { const e = mkNpc(DEF[id]); placeNear(e, x, y); S.ents.push(e); return e; };
// 退伍、逃兵：帶著的兵、過路人、逃兵都收掉（mil.js 叫）
function bhGone() { if (!S || !S.ents) return; const X = milS(); X.sh = null; bhDrop(e => /^bh_(m|tv_|salt|des)/.test(e.def)); }

/* ---------- 入伍、升階（門檻照舊版 ROUTES.warlord.gates） ---------- */
const wlIn = () => milIn() && milF() === 'wl';
function bhWhy(r) {
  const X = milS(), rep = repOf('warlord'), wanted = (P.wanted || 0) >= 2;
  if (X.wban) return '白虎軍不收逃兵';
  if (X.ban || ytDes()) return `白虎軍不收${X.ban ? '破曉' : '別軍'}的逃兵`;
  if (r === 0) return '';
  if (X.svc && milF() !== 'wl') return `已經是${armyName().replace('軍團', '')}的正式兵（正式兵只能在一邊）`;
  if (r === 1) return X.wr < 1 && rep < 10 ? `白虎軍聲望要 10（現在 ${Math.floor(rep)}）` : X.wr < 1 && X.worders < 1 ? '要先做過一件白虎軍令' : wanted ? '被通緝的不收' : '';
  if (!wlIn() || X.awol !== null) return '要在役（入伍、沒擅離）才能升';
  if (r === 4) return ytCapWhy(rep, '白虎軍');
  const need = [0, 0, [25, 'wtop', '守稅卡拿過一次上評'], [45, 'wseason', `一期內稅卡收足 ${BH.CHECK.seasonTax} 兩（這一期 ${X.wtax} 兩）`]][r];
  return rep < need[0] ? `白虎軍聲望要 ${need[0]}（現在 ${Math.floor(rep)}）` : !X[need[1]] ? need[2] : '';
}
function bhJoin() { const X = milS(), w = bhWhy(0); if (w) return log(w + '。', 'bad'); X.wr = Math.max(X.wr, 0); log('你在白虎軍的名冊上按了手印：民伕。不簽約、不當值、不領餉；可以接守稅卡。', 'good'); facBanner('白虎軍・民伕'); UI.refresh(); }
function bhEnlist() {
  const X = milS(), w = bhWhy(1); if (w) return log(w + '。', 'bad');
  const d = mDay(), r = Math.max(1, X.wr);
  Object.assign(X, { wr: r, svc: 1, f: 'wl', since: d, termStart: d, due: 0, tn: 0, missed: 0, awol: null, payNext: d + MIL.PAY_EVERY, fine: 0, leave: { used: 0, from: 0, to: 0 }, roll: {}, turned: {}, circ: 0, wtax: 0, skims: 0, skimmed: 0, cw: null });
  const g = milIssue(gearFor(r));
  log(`在白虎軍簽了一期（${MIL.TERM} 日）：成為${MIL.WRANKS[r]}。領了制式裝備：${g}。每 ${MIL.DUTY_EVERY} 日當值一次，到渡陰關關樓前點卯。`, 'good'); facBanner(`入伍・白虎軍${MIL.WRANKS[r]}`);
  UI.refresh();
}
function bhPromote() {
  const X = milS(), r = X.wr + 1, w = bhWhy(r); if (r > 4 || w) return log((w || '已經是隊正了') + '。', 'bad');
  X.wr = r; log(`升為白虎軍${MIL.WRANKS[r]}。`, 'good'); facBanner(`升階・白虎軍${MIL.WRANKS[r]}`);
  if (r === 3) log(`另發${milIssue(MIL.GEAR[3])}。`, 'good');
  UI.refresh();
}
// 期滿對帳兩軍共用（mil.js milAudit）
PRICE_MULTS.push((e) => (shopOf(e) === 'dy_smith' && wlIn() ? MIL.DISC[milRank()] : 1));
// 倒賣軍需：在役的白虎兵把發的裝備拿去賣（破曉的制式裝備照樣不能賣）；六成被查出：通緝 +50、降一階
{ const s0 = sell; sell = function (e, idx, n) {
  const X = S.mil, it = P.inv[idx], sh = shopOf(e);
  if (!wlIn() || !it || it.st || !X.gear[it.id] || !SHOPS[sh]) return s0(e, idx, n);
  const g0 = X.gear[it.id], c0 = cleanCount(it.id); X.gear[it.id] = 0; const r = s0(e, idx, n); const sold = c0 - cleanCount(it.id);
  X.gear[it.id] = Math.max(0, g0 - sold); if (!X.gear[it.id]) delete X.gear[it.id];
  if (sold > 0 && bhT('emb', BH.EMB.p)) { X.wr = Math.max(1, X.wr - 1); addW('mil_emb', null, BH.EMB.w); log(`倒賣軍需的事傳到了關樓：降為${MIL.WRANKS[X.wr]}。`, 'bad'); facBanner('倒賣軍需被查'); }
  return r;
}; }

/* ---------- 軍令 ---------- */
const bhOrdWhy = (op) => { const X = milS(); return X.wr < 0 ? '先報名當民伕' : X.wban ? '逃兵不派軍令' : X.wo ? '手上還有一件白虎軍令' : op !== 'tax' && !wlIn() ? '營兵起才派' : X.awol !== null ? '擅離中' : ''; };
function bhTake(op) {
  const X = milS(), w = bhOrdWhy(op); if (w) return log(w + '。', 'bad');
  const o = X.wo = { op, day: mDay() };
  if (op === 'smuggle') { o.at = ri(0, BH_SMUG.length - 1); o.st = 'go'; }
  if (op === 'catch') { o.at = ri(0, BH_HIDE.length - 1); o.st = 'hide'; }
  log(`接下白虎軍令：${BH_OPS[op][0]}。${bhNote(o)}`, 'good'); bhSync(); UI.refresh();
}
function bhNote(o) {
  if (o.op === 'tax') return S.mil.sh ? `這一班第 ${S.mil.sh.i + 1}／${S.mil.sh.n} 位・稅銀 ${S.mil.sh.tax} 兩。` : '到東門外稅箱旁那一格站班。';
  if (o.op === 'smuggle') return o.st === 'fight' ? '私鹽幫動手了！' : `今夜堵${BH_SMUG[o.at][2]}。兩個兵跟著你走。`;
  if (o.op === 'catch') { const d = DEF['bh_des' + o.at]; return `名冊上的名字：${d.n}，${d.mark}。聽說躲在${BH_HIDE[o.at][2]}一帶。`; }
  return '';
}
function bhOrdDrop() { const X = milS(); if (!X.wo) return; if (X.sh) return log('站著班呢，先交班。', 'bad'); X.wo = null; bhGone(); log('把白虎軍令繳了回去。', 'bad'); UI.refresh(); }
// 交差：聲望、當值、抓來的民伕的帳銷掉
function bhDone(op, rep) {
  const X = milS(), md = mDay(); X.wo = null; X.worders++; if (milF() === 'wl') X.turned[md] = 1;
  if (op !== 'tax') milLed(`${BH_OPS[op][0]}・交差${rep ? '' : '（收了錢、沒加聲望）'}`);
  if (X.cw) { X.cw = null; log('抓丁的那筆帳銷了。', 'good'); }
  log(`白虎軍令交差：${BH_OPS[op][0]}。${isDuty(md) && milF() === 'wl' ? (X.roll[md] ? '今天的當值辦完了。' : '今天還沒點卯。') : ''}`, 'good');
  if (rep) facRep('warlord', rep, BH_OPS[op][0]); UI.refresh();
}

/* ---------- 守稅卡：過路人一個一個走來；頭上四個選項；班末交班、上中下評 ---------- */
function bhTraveller() {
  const C = BH.CHECK, ids = Object.keys(C.who), tot = ids.reduce((a, k) => a + C.who[k][1], 0);
  let u = rnd() * tot, k = ids[ids.length - 1]; for (const id of ids) { u -= C.who[id][1]; if (u < 0) { k = id; break; } }
  const W = C.who[k], val = ri(W[2][0], W[2][1]), hide = W[3] && rnd() < W[3] ? ri(W[4][0], W[4][1]) : 0;
  const pTell = Math.min(C.tell.hi, C.tell.a + C.tell.k * profLv('shuo')), err = Math.max(C.est.lo, C.est.a - C.est.k * profLv('jian'));
  const nerv = (hide > 0 || k === 'fugitive') && rnd() < pTell, mid = (val + hide) * (1 + (rnd() * 2 - 1) * err * 0.5);
  return { k, val, hide, nerv: nerv ? 1 : 0, est: [Math.max(0, Math.round(mid * (1 - err))), Math.round(mid * (1 + err))], bribe: ri(C.bribe[0], C.bribe[1]) + (k === 'salt' ? 10 : 0) };
}
const shTv = () => S.ents.find(e => DEF[e.def] && DEF[e.def].bhtv && !e._go && !e.dead);
const atPost = () => mapId() === 'guandao' && P.x === BH_POST[0] && P.y === BH_POST[1];
function bhShift() {
  const X = milS(), C = BH.CHECK, n = ri(C.n[0], C.n[1]);
  const T = window.BH_TEST && window.BH_TEST.tv;
  X.sh = T ? { n: T.length, i: 0, tax: 0, t0: S.t, list: T.map(t => Object.assign({ hide: 0, nerv: 0, bribe: 10 }, t, { est: t.est || [t.val, t.val] })), how: [] } : { n, i: 0, tax: 0, t0: S.t, list: Array.from({ length: n }, bhTraveller), how: [] };
  UI.stopAuto(); log(`你站到稅箱旁，接過同袍手裡的貨單冊子。這一班 4 小時，定額 ${C.quota} 兩。`, 'sys'); facBanner('守稅卡・開班');
  bhNext();
}
function bhNext() {
  const X = milS(), sh = X.sh; if (!sh) return;
  if (sh.i >= sh.n) return bhSettleHead();
  const p = sh.list[sh.i], e = bhSpawn('bh_tv_' + p.k, BH_STOP[0] + 8, BH_STOP[1] + (sh.i % 2)); e.fx = -1;
  bhRun();
}
// 自己往前推時間，讓過路人走過來（真實時間一步 0.12 秒；測試時一口氣跑完）
let BH_RUN = 0;
function bhRun() {
  if (BH_RUN) return;
  const step = () => {
    BH_RUN = 0; const X = S && S.mil, sh = X && X.sh, e = sh && shTv(); if (!e || !atPost() || S.over || S.arrest) return;
    if (e.x === BH_STOP[0] && e.y === BH_STOP[1]) return bhHead(e);
    if (HEAD || ACT || PANEL) return;
    passTime(2, { safe: 1 });
    if (window.ACT_FAST) step(); else BH_RUN = setTimeout(step, 120);
  };
  if (window.ACT_FAST) { for (let i = 0; i < 40 && S.mil.sh && !HEAD; i++) step(); } else BH_RUN = setTimeout(step, 60);
}
function bhHead(e) {
  const X = milS(), sh = X.sh, p = sh.list[sh.i], C = BH.CHECK, n = Math.round(p.val * C.rate);
  e.fx = -1; UI.stopAuto();
  const ex = Math.round(p.val * C.extort), sore = X.hk[p.k];   // 刁難過同一種人：他們記得你（V2-KA）
  if (sore) { UI.emote(e, '…'); markOn(e, 'warn', 2400); }
  headOpen({ kind: 'ent', e, line: `${sore ? '「……又是你這位軍爺。」' : ''}${p.k === 'refugee' ? '「就一捆舊衣裳……」' : `「貨值 ${p.val} 兩。」`}你估 ${p.est[0]}–${p.est[1]}${p.nerv ? '・他眼神亂飄' : ''}`,
    rows() { return [[{ act: 'bh_tax', label: '照章抽稅', extra: `十抽其二・${n} 兩進稅箱` }, { act: 'bh_search', label: '搜', extra: '半小時・搜出私貨照價抽稅並罰沒' },
      { act: 'bh_bribe', label: '收錢放行', extra: `他塞 ${p.bribe} 兩・輕惡・同袍看得到`, cls: 'crime' }, { act: 'bh_pass', label: '放行', extra: p.k === 'refugee' ? '不收一文・輕善' : '不收稅' }],
      [{ act: 'bh_extort', label: '刁難多收', extra: `多收三成五・${ex} 兩進稅箱${p.k === 'refugee' ? '・欺負難民：輕惡' : ''}${p.k === 'refugee' || p.k === 'merchant' ? '・渡陰關繁榮 −0.3' : ''}`, cls: 'crime' }]]; },   // 刁難另起一排（排在上面）
    on: { bh_tax() { bhDo('tax'); }, bh_search() { bhDo('search'); }, bh_extort() { bhDo('extort'); }, bh_bribe() { bhDo('bribe'); }, bh_pass() { bhDo('pass'); } } });
}
const bhMates = () => ['dy_g1', 'dy_g2'].map(bhWho).filter(g => g && g.st !== 's' && mdist(g, P) <= 6);
function bhDo(how) {
  const X = milS(), sh = X.sh, p = sh.list[sh.i], e = shTv(), C = BH.CHECK; if (!e) return;
  const mins = Math.round(C.hours * 60 / sh.n / 2) + (how === 'search' ? C.searchH * 60 : 0);
  const fin = (n, line, txt, cls) => {
    if (n) { sh.tax += n; UI.float(BH_BOX[0], BH_BOX[1], `+${n} 兩`, '#ffe27a'); }
    say(e, line); log(txt, cls || ''); sh.how.push(how); sh.i++;
    e._go = 1; e._path = null; e.fx = -1; UI.refresh();
    if (window.ACT_FAST) bhNext(); else setTimeout(bhNext, 700);
  };
  headClose();
  if (how === 'search') return actRing(mins, '搜身', () => {
    passTime(mins, { safe: 1 }); if (S.over) return;
    let n = Math.round(p.val * C.rate);
    if (p.k === 'fugitive') { if (typeof twShift === 'function') twShift('O', C.O, 'duyin'); facRep('warlord', 1, '搜出通緝犯'); UI.float(e.x, e.y, '通緝犯！', '#ff8a7a'); sh.i++; sh.how.push(how); sh.tax += n; bhDrop(x => x === e); log(`搜出來了：這人是通緝犯！押進關樓，渡陰關治安上升。照章抽了 ${n} 兩。`, 'good'); if (window.ACT_FAST) bhNext(); else setTimeout(bhNext, 700); return; }
    if (p.hide) { n = Math.round((p.val + p.hide) * C.rate + p.hide * C.fine); UI.float(e.x, e.y, '私貨！', '#ff8a7a'); UI.emote(e, '……'); return fin(n, '「……認栽。」', `搜出夾帶的私貨（約 ${p.hide} 兩）！照價抽稅並罰沒，共 ${n} 兩。`, 'good'); }
    fin(n, '「我說了沒東西吧。」', `搜了一遍，沒有夾帶。照章抽了 ${n} 兩。`);
  });
  passTime(mins, { safe: 1 }); if (S.over) return;
  if (how === 'tax') { const n = Math.round(p.val * C.rate); return fin(n, '「……拿去。」', `照章抽了 ${n} 兩。`); }
  if (how === 'pass') { if (p.k === 'refugee') lawDeed('mil_mercy', true); return fin(0, X.hk[p.k] ? '「……哼。」' : p.k === 'refugee' ? '「謝謝軍爺，謝謝軍爺……」' : '「多謝。」', p.k === 'refugee' ? '放了難民過關，沒收一文。' : `放了${BH.CHECK.who[p.k][0]}過關。`); }
  // 刁難多收（舊版 extort）：多收貨值三成五；欺負難民算輕惡；難民、行商被刁難，渡陰關繁榮 −0.3。被刁難的人記得你
  if (how === 'extort') {
    const n = Math.round(p.val * C.extort), weak = p.k === 'refugee';
    if (weak) lawDeed('mil_harass', true);
    if ((weak || p.k === 'merchant') && typeof twShift === 'function') twShift('P', C.P, 'duyin');
    X.hk[p.k] = day(); UI.emote(e, weak ? '…' : '！'); UI.float(e.x, e.y, '被刁難', '#ff8a7a');
    return fin(n, weak ? '「……這是我全部的家當了。」' : p.k === 'merchant' ? '「白虎軍的，比斷路幫還狠。」' : '「……記住你了。」', `橫挑鼻子豎挑眼，多收了 ${n} 兩。${weak ? '難民抱著空了一半的包袱，一步一回頭地進了關。' : ''}`, 'crime');
  }
  // 收錢放行：錢進你口袋；旁邊的同袍頭上亮眼睛，每次 0.12 去檢舉
  P.gold += p.bribe; lawDeed('mil_bribe', false);
  const ms = bhMates(); for (const g of ms) markOn(g, 'eye', 2800);
  if (ms.length && bhT('report', C.pReport)) { const g = ms[0]; markOn(g, 'warn', 4000); say(g, '「……我得往上報。」'); if (milIn()) X.fine++; X.brigP = 1; log(`${eName(g)}看見你收錢，往關樓報了上去：罰餉一旬，交班後禁閉一日。`, 'bad'); }
  fin(0, '「軍爺明白人。」', `收了 ${p.bribe} 兩，揮手放行。`, 'crime');
}
const bhGrade = (tax) => (tax >= BH.CHECK.quota ? 3 : tax >= BH.CHECK.quota * BH.CHECK.mid ? 2 : 1);
function bhSettleHead() {
  const X = milS(), sh = X.sh; if (!sh || HEAD) return;
  const g = bhGrade(sh.tax), sk = Math.round(sh.tax * BH.CHECK.skim);
  UI.stopAuto();
  unsay(); headOpen({ kind: 'obj', at: BH_BOX, title: '交班', text: `這一班收了稅銀 ${sh.tax} 兩（定額 ${BH.CHECK.quota}）：${MIL.GRADE[g]}。稅銀繳進渡陰關的財庫。`,
    opts: [{ label: `照實繳庫・${MIL.GRADE[g]}・聲望 +${g}`, fn: () => bhSettle(0) }].concat(sk ? [{ label: `剋扣三成・吞 ${sk} 兩・中惡`, cls: 'crime', fn: () => bhSettle(1) }] : [],
      g < 3 ? [{ label: `謊報上評・聲望 +3・期滿對帳多兩成會被查`, cls: 'crime', fn: () => bhSettle(0, 0, 1) }] : []) });
}
// quick：人走開了，當場結帳、不花時間
function bhSettle(skim, quick, lie) {
  const X = milS(), sh = X.sh; if (!sh) return;
  const left = Math.max(10, sh.t0 + BH.CHECK.hours * 60 - S.t);
  X.sh = null;   // 先拿掉：交班跑時間時，每一步的 bhTick 不會再結一次
  const done = () => {
    if (!quick) { passTime(left, { safe: 1 }); if (S.over) return; }
    let tax = sh.tax;
    if (skim) { const n = Math.round(tax * BH.CHECK.skim); tax -= n; P.gold += n; X.skims++; X.skimmed += n; lawDeed('mil_skim', false); }
    const g0 = bhGrade(tax), g = lie ? 3 : g0;   // 謊報：聲望照上評、不算稅卡上評（V2-KA）
    if (lie) X.lies++;
    milLed(`守稅卡・稅銀 ${tax} 兩・${lie ? `報上評（實為${MIL.GRADE[g0]}）` : MIL.GRADE[g]}${skim ? `・剋扣 ${sh.tax - tax} 兩` : ''}${sh.how.includes('extort') ? '・有刁難' : ''}`, skim ? 'skim' : lie ? 'lie' : '');
    if (typeof twShift === 'function') twShift('T', tax, 'duyin');
    X.wtax += tax; if (milF() === 'wl' && X.wtax >= BH.CHECK.seasonTax && !X.wseason) { X.wseason = 1; log(`這一期稅卡收足 ${BH.CHECK.seasonTax} 兩了。`, 'good'); }
    if (g === 3 && !skim && !lie) X.wtop++;
    facBanner(`守稅卡・${MIL.GRADE[g]}${lie ? '（謊報）' : ''}`);
    log(`稅銀 ${tax} 兩繳進渡陰關財庫：${MIL.GRADE[g]}${lie ? `（實為${MIL.GRADE[g0]}，謊報）` : ''}。`, lie ? 'crime' : g === 3 ? 'good' : 'sys');
    const m = bhWho('dy_g1'); if (m) say(m, g === 3 ? '「行啊，一班收足了。」' : g === 2 ? '「差一點。」' : '「這麼點，上頭要罵人的。」');
    bhDone('tax', g);
    if (X.brigP) { X.brigP = 0; milBrig(true); }
  };
  if (quick) done(); else actRing(left, '交班', done);
}

/* ---------- 緝私：兩個兵跟著你，夜裡在私鹽道口或後巷等；背封貨的人撞上來：拿下（私鹽幫動手）／收錢放人 ---------- */
const smugNight = () => { const h = hour(); return h >= 20 || h < 4; };
function bhSmugTick(o) {
  if (mapId() !== 'guandao') return;
  if (o.st !== 'done' && !o.lead && !['bh_m1', 'bh_m2'].every(bhWho)) for (const id of ['bh_m1', 'bh_m2']) if (!bhWho(id)) { const m = bhSpawn(id, P.x - 1, P.y); m.follow = 1; m._bh = 1; say(m, '「軍爺，帶路吧。」'); }
  const [tx, ty] = BH_SMUG[o.at];
  if (o.st === 'go' && smugNight() && Math.abs(P.x - tx) + Math.abs(P.y - ty) <= 3 && !P._away) {
    o.st = 'wait'; o.w = S.t + 20; log('你帶著兩個兵貼著牆根蹲下來。等。', 'sys');
  }
  if (o.st === 'wait' && S.t >= o.w && !bhWho('bh_salt')) {   // 從小徑／巷子深處走出來
    const from = o.at === 0 ? [39, 66] : [17, 58]; bhSpawn('bh_salt', from[0], from[1]); o.st = 'come';
  }
  const s = bhWho('bh_salt');
  if (o.st === 'come' && s && mdist(s, P) <= 2 && !HEAD && !PANEL && !ACT) bhSmugHead(s, o);
  if (o.st === 'fight' && !S.ents.some(e => e._bhf && !e.dead)) {
    o.st = 'done'; if (typeof twShift === 'function') twShift('T', BH.SMUGGLE.seize, 'duyin');
    log(`私鹽幫打趴了，鹽包扣下來，${BH.SMUGGLE.seize} 兩進了渡陰關的財庫。`, 'good'); bhMenHome(); bhDone('smuggle', BH.OP_REP.smuggle);
  }
}
function bhSmugHead(s, o) {
  UI.stopAuto(); unsay(); UI.emote(s, '！'); const n = o.bribe || (o.bribe = ri(BH.SMUGGLE.bribe[0], BH.SMUGGLE.bribe[1]));
  headOpen({ kind: 'ent', e: s, line: `他看見你的號衣，腳步頓住，把一個錢袋往前遞：「軍爺，行個方便。」`,
    rows() { return [[{ act: 'bh_seize', label: '拿下', extra: '他的同夥會動手・你帶的兵幫你打' }, { act: 'bh_sbribe', label: '收錢放人', extra: `${n} 兩・輕惡・這趟不加聲望`, cls: 'crime' }]]; },
    on: {
      bh_seize() { headClose(); o.st = 'fight'; const x = s.x, y = s.y; bhDrop(e => e === s);
        for (const [dx, dy] of [[0, 0], [1, 1], [-1, 1], [0, 2]]) { if (S.ents.filter(e => e._bhf).length >= 2) break; if (!passable(x + dx, y + dy) || entAt(x + dx, y + dy) || (P.x === x + dx && P.y === y + dy)) continue; const b = spawnFoe('bandit', x + dx, y + dy); b._bhf = 1; b.aw = 1; b.seen = S.t; b.hx = x; b.hy = y; UI.emote(b, '「跟他們拼了！」'); }
        edgeFlash('rgba(200,40,30,.4)'); log('「拿下！」——他把鹽包一扔，同夥從暗處撲了出來！', 'bad'); },
      bh_sbribe() { headClose(); P.gold += n; lawDeed('mil_bribe', false); for (const m of ['bh_m1', 'bh_m2'].map(bhWho).filter(Boolean)) markOn(m, 'eye', 2800);
        say(s, '「軍爺明白人。」'); s._go = 1; o.st = 'done'; log(`收了 ${n} 兩，看著他背著鹽包走遠。`, 'crime'); bhMenHome(); bhDone('smuggle', 0); }
    } });
}
function bhMenHome() { for (const id of ['bh_m1', 'bh_m2']) { const m = bhWho(id); if (m) { m.follow = 0; m._home = 1; } } }

/* ---------- 抓逃兵：他躲著；看見你就跑（跑不快）；追上了：押回去／收錢放人／放他走 ---------- */
function bhCatchTick(o) {
  if (mapId() !== 'guandao') return;
  const id = 'bh_des' + o.at; let e = bhWho(id);
  if (!e && o.st !== 'done') { e = bhSpawn(id, BH_HIDE[o.at][0], BH_HIDE[o.at][1]); e._bh = 1; }
  if (!e || o.st === 'done') return;
  if (o.st === 'hide' && mdist(e, P) <= 6 && los(e.x, e.y, P.x, P.y) && !P._away) { o.st = 'run'; e._run = 1; UI.emote(e, '！'); say(e, '「……！」'); UI.stopAuto(); log(`${eName(e)}看見你，轉身就跑！`, 'bad'); }
  if (o.st === 'run' && mdist(e, P) <= 1 && !HEAD && !PANEL && !ACT) { o.st = 'caught'; e._run = 0; bhCatchHead(e, o); }
  if (o.st === 'caught' && mdist(e, P) > 2) { o.st = 'run'; e._run = 1; }
}
const unsay = () => { for (const s of SAYS.slice()) sayDrop(s); };   // 要做決定時先收掉舊的對白泡泡，免得蓋住選項
function bhCatchHead(e, o) {
  UI.stopAuto(); unsay(); const n = o.bribe || (o.bribe = ri(BH.CHECK.bribe[0], BH.CHECK.bribe[1]));
  const gone = (t, cls) => { headClose(); bhDrop(x => x === e); o.st = 'done'; log(t, cls); };
  headOpen({ kind: 'ent', e, line: '他喘著氣跪下來：「家裡還有老娘……求你，就當沒看見我。」',
    rows() { return [[{ act: 'bh_bring', label: '押回去', extra: `交給關樓・聲望 +${BH.OP_REP.catch}` }, { act: 'bh_cbribe', label: '收錢放人', extra: `他摸出 ${n} 兩・輕惡`, cls: 'crime' }, { act: 'bh_free', label: '放他走', extra: '輕善・不加聲望' }]]; },
    on: {
      bh_bring() { actRing(30, '綁人', () => { passTime(30, { safe: 1 }); gone(`把${eName(e)}綁了，交給守關兵押回關樓。`, 'good'); bhDone('catch', BH.OP_REP.catch); }); },
      bh_cbribe() { P.gold += n; lawDeed('mil_bribe', false); say(e, '「……謝、謝謝。」'); gone(`收了 ${n} 兩，你轉過身去。他一溜煙跑了。`, 'crime'); bhDone('catch', 0); },
      bh_free() { lawDeed('mil_free', true); UI.emote(e, '♥'); gone('你鬆了手。他磕了個頭，跑得不見人影。', 'good'); bhDone('catch', 0); }
    } });
}

/* ---------- 人的動作：點卯的兵早上排隊、跟班的兵回營、過路人走到稅卡再進關、背鹽的往你走、逃兵跑 ---------- */
{ const nt0 = npcTurn; npcTurn = function (e) {
  const d = DEF[e.def]; if (!d || !d.bh && !d.bhtv && !d.bhsalt && !d.bhdes) return nt0(e);
  if (d.bhtv) { if (e._go) { const to = e._go === 1 ? [BH_POST[0] - 1, BH_POST[1] + 1] : BH_IN; if (e.x === to[0] && e.y === to[1]) e._go = 2; if (mdist(e, { x: BH_IN[0], y: BH_IN[1] }) <= 1 || (e._gt = (e._gt || 0) + 1) > 40) bhDrop(x => x === e); else stepTo(e, to[0], to[1]); } else if (e.x !== BH_STOP[0] || e.y !== BH_STOP[1]) stepTo(e, BH_STOP[0], BH_STOP[1]); return; }   // 離開時繞過你，從你身後進關
  if (d.bhsalt) { if (e._go) { const f = S.mil.wo && S.mil.wo.at === 1 ? [13, 58] : [39, 66]; if (mdist(e, { x: f[0], y: f[1] }) <= 1) bhDrop(x => x === e); else stepTo(e, f[0], f[1]); } else if (!HEAD && mdist(e, P) > 1) stepTo(e, P.x, P.y); return; }
  if (d.bhdes) { if (e._run && !P._away && rnd() < .6) fleeStep(e); return; }   // 跑不快：十步跑六步
  if (e._home) { if (mdist(e, { x: BH_BARRACK[0], y: BH_BARRACK[1] }) <= 1) bhDrop(x => x === e); else stepTo(e, BH_BARRACK[0], BH_BARRACK[1]); return; }
  if ((d.bhr || e.def === 'bh_wu') && hour() >= 5 && hour() < 8) { if (e.x !== d.pos[0] || e.y !== d.pos[1]) stepTo(e, d.pos[0], d.pos[1]); return; }   // 點卯時站定自己那格，不閒晃
  return nt0(e);
}; }
// 每一步：點卯的兵早上來、八點散；軍令的人；守稅卡站開了就開班；離了稅卡算交班
function bhTick() {
  if (!S || S.over) return;
  const X = milS(), o = X.wo;
  if (X.cw && mDay() > X.cw.until) { const w = X.cw.w; X.cw = null; if (w > 0) { addW('refuse', null, w); log('抓來當民伕，十天沒交一件軍令：原來的案子又翻了出來。', 'bad'); } }
  if (mapId() !== 'guandao') return;
  const h = hour(), want = h >= 5 && h < 8;
  for (const id of BH_FORM.map((_, i) => 'bh_r' + (i + 1)).concat('bh_wu')) {
    const e = S.ents.find(x => x.def === id);
    if (want && !e) bhSpawn(id, BH_BARRACK[0], BH_BARRACK[1]);
    else if (e && !want && (h >= 9 || h < 5 || mdist(e, { x: BH_BARRACK[0], y: BH_BARRACK[1] }) <= 1) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  }
  if (!o) return;
  if (o.op === 'smuggle') bhSmugTick(o);
  if (o.op === 'catch') bhCatchTick(o);
  if (o.op === 'tax' && X.sh && !atPost() && !ACT) { headClose(); log('你離開了稅卡，這一班就這麼交了。', 'bad'); bhDrop(e => DEF[e.def] && DEF[e.def].bhtv); bhSettle(0, 1); }
}
{ const tp0 = tickPlayer; tickPlayer = function (o) { tp0(o); bhTick(); }; }
function bhSync() { if (S && S.mil && S.mil.wo && mapId() === 'guandao') bhTick(); }

/* ---------- 走到格子上：站上稅卡開班、站上隊列空位點卯、擅離回關樓 ---------- */
const bhRollWhy = () => { const X = milS(); return wlIn() && rollOpen() && !X.roll[mDay()] && X.awol === null && !(typeof kaPostOn === 'function' && kaPostOn()); };   // 調防時改到調去的地方（mil_dark.js）
const atTower = () => mapId() === 'guandao' && P.x >= 8 && P.x <= 14 && P.y >= 30 && P.y <= 40;
function bhStepped() {
  if (!S || S.over || S.arrest || ACT || PANEL || mapId() !== 'guandao') return;
  const X = milS();
  if (wlIn() && X.awol !== null && atTower()) return milReturn();
  if (P.x === BH_SLOT[0] && P.y === BH_SLOT[1] && bhRollWhy()) return bhRoll();
  if (atPost() && X.wo && X.wo.op === 'tax') { if (!X.sh) return bhShift(); const e = shTv(); if (e && e.x === BH_STOP[0] && e.y === BH_STOP[1]) bhHead(e); else if (e) bhRun(); else if (X.sh.i >= X.sh.n) bhSettleHead(); else bhNext(); }
}
{ const ms0 = mapStepped; mapStepped = function () { ms0(); bhStepped(); }; }
{ const w0 = waitTurn; waitTurn = function () { w0(); bhStepped(); }; }
// 點卯：伍長一個一個唱名，唱到的喊「到！」；唱到你頭上跳「到！」
function bhRoll() {
  const X = milS(), wu = bhWho('bh_wu'), md = mDay();
  const line = BH_FORM.map((_, i) => bhWho('bh_r' + (i + 1))).filter(e => e && BH_FORM.some(([x, y]) => e.x === x && e.y === y));
  const gap = 520, ms = window.ACT_FAST ? 0 : 1;
  if (wu) say(wu, '「點卯！」');
  line.forEach((e, i) => { setTimeout(() => { if (wu) say(wu, `「${eName(e)}！」`); }, (i + 1) * gap * ms); setTimeout(() => say(e, '「到！」'), ((i + 1) * gap + 260) * ms); });
  const tP = (line.length + 1) * gap;
  setTimeout(() => { if (wu) say(wu, `「${P.name}！」`); }, tP * ms);
  actRing(30, '點卯', () => {
    say(P, '「到！」'); passTime(30, { safe: 1 }); if (S.over) return;
    X.roll[md] = 1; X.circ = 0; log(`白虎軍伍長唱到你的名字，你挺胸喊了一聲「到！」。點卯了。${X.turned[md] ? '' : '今天還要交一件白虎軍令。'}`, 'good'); wjmRoll(); UI.refresh();
  });
  if (ACT && !window.ACT_FAST) ACT.dur = tP + 500;
}

/* ---------- 抓丁：不是哪一軍的正式兵、在渡陰關或灰窯鎮被盤查，有嫌疑或繳不出罰金：兵直接拉你走 ---------- */
const draftHere = () => (mapId() === 'guandao' || mapId() === 'wild') && inTown(P.x, P.y);
function draftCase(mode) {
  const X = milS(); if (!draftHere() || X.wban || (mode !== 'check' && mode !== 'fine')) return null;
  if (milF() === 'wl') return null;
  const broke = mode === 'fine' && P.gold < fineOf();
  if (!((P.wanted || 0) === 1 || broke)) return null;
  return milF() ? { fine2: 2 * Math.max(10, fineOf()) } : { draft: 1 };
}
function draftHead(g, c) {
  S.arrest = null; g._lost = S.t + 6; UI.stopAuto(); unsay();
  const mode = lawSt().mode;
  headOpen({ kind: 'ent', e: g, line: c.draft ? '兵拿繩子在手上繞了兩圈：「白虎軍正缺民伕。跟我走，這案子就不追了。」' : `兵看了你的軍籍：「${armyName().replace('軍團', '')}的兵在王法地界犯事，罰金加倍。」`,
    rows() {
      return [c.draft ? [{ act: 'dr_go', label: '跟他走', extra: `當白虎軍民伕・${BH.CW_DAYS} 日內交一件軍令銷案` }, { act: 'dr_buy', label: '花 80 兩買替', extra: `${BH.BUYOUT} 兩・今天不再攔你`, dis: P.gold < BH.BUYOUT }, { act: 'dr_run', label: '跑', extra: `算拒捕・${pc(fleeP())}`, cls: 'danger' }]
        : [{ act: 'dr_fine2', label: '亮出軍籍', extra: `罰金 ${c.fine2} 兩・不充軍`, dis: P.gold < c.fine2 }, { act: 'dr_law', label: '照規矩來', extra: '照常盤查' }]];
    },
    on: Object.fromEntries(['dr_go', 'dr_buy', 'dr_run', 'dr_fine2', 'dr_law'].map(k => [k, function () { headClose(); lawSt().mode = mode; drAct(k, g, c); }]))
  });
}
// 抓丁的三條路（頭上和盤查面板共用）：跟他走、買替、跑；破曉兵亮軍籍繳加倍罰金
function drAct(k, g, c) {
  if (k === 'dr_go') return draftGo(g);
  if (k === 'dr_buy') { if (P.gold < BH.BUYOUT) return; P.gold -= BH.BUYOUT; if (typeof twShift === 'function') twShift('T', BH.BUYOUT, twId()); letGo(`你塞了 ${BH.BUYOUT} 兩，兵另外拉了個人去頂。`, 'sys'); say(g, '「算你識相。」'); }
  else if (k === 'dr_fine2') { if (P.gold < c.fine2) return; P.gold -= c.fine2; if (typeof twShift === 'function') twShift('T', c.fine2, twId()); clearW(0); letGo(`繳了加倍的罰金 ${c.fine2} 兩。`, 'sys'); }
  else if (k === 'dr_run') return LC0('flee', g);
  else { S.arrest = g.id; return ARREST0(g); }
  save(); UI.refresh();
}
function draftGo(g) {
  const X = milS(), s = lawSt(), w = s.w;
  actRing(30, '跟著走', () => {
    passTime(30, { safe: 1 }); if (S.over) return;
    confiscate(); clearW(0); letGo('', ''); X.wr = Math.max(0, X.wr); X.cw = { w, until: mDay() + BH.CW_DAYS };
    log(`你被兵押著畫了押：白虎軍民伕。案子先壓著——${BH.CW_DAYS} 日內交一件白虎軍令就銷，不然原案回來。`, 'bad'); facBanner('抓丁・白虎軍民伕'); save(); UI.refresh();
  });
}
const ARREST0 = UI.arrest;
// 盤查面板（灰窯鎮、關裡被差役攔下）：照舊的盤查選項，多兩條抓丁的路；「跑」就是原本的逃
let drC = null;
UI.arrest = (g) => { drC = draftCase(lawSt().mode); return ARREST0(g); };
{ const mo0 = meetOpts; meetOpts = function (mode) { const o = mo0(mode); if (!drC || (mode !== 'check' && mode !== 'fine')) return o;
  return (drC.draft ? [['dr_go', '跟他走', `充白虎軍民伕・${BH.CW_DAYS} 日內交一件軍令銷案`], ['dr_buy', `花 ${BH.BUYOUT} 兩買替`, '今天不再攔你', '', P.gold < BH.BUYOUT]]
    : [['dr_fine2', '亮出軍籍', `${armyName().replace('軍團', '')}兵罰金加倍 ${drC.fine2} 兩・不充軍`, '', P.gold < drC.fine2]]).concat(o); }; }
const LC0 = lawChoose;
lawChoose = function (act, g) { const c = drC; drC = null; if (c && act.startsWith('dr_')) { S.arrest = null; return drAct(act, g, c); } return LC0(act, g); };
{ const ts0 = taxStop; taxStop = function (g) { const r = ts0(g); const c = r && draftCase('check'); if (c) draftHead(g, c); return r; }; }

/* ---------- 鬼市突查：在役的白虎兵人在關裡，守關兵來叫你帶隊；你進了後巷才查，抓到背貨的照緝私辦 ---------- */
{ const rs0 = raidStart; raidStart = function (n, live) {
  const X = S.mil;
  if (X && X.lead && X.lead.n === n) {
    if (inAlley(P.x, P.y)) { X.lead = null; rs0(n, false); log('你帶著守關兵衝進後巷，鬼市一哄而散！', 'good'); facBanner('帶隊突查鬼市'); bhLeadCatch(); return; }
    if (S.t > X.lead.t + 60) { X.lead = null; bhDrop(e => e._lead); rs0(n, false); }
    return;
  }
  if (live && wlIn() && inTown(P.x, P.y) && !inAlley(P.x, P.y) && !S.arrest) {
    X.lead = { n, t: S.t };
    for (const id of ['dy_raid1', 'dy_raid2']) { const g = mkNpc(DEF[id]); placeNear(g, P.x + 1, P.y); g._until = S.t + 90; g.follow = 1; g._lead = 1; S.ents.push(g); }
    UI.stopAuto(); facBanner('突查鬼市：帶守關兵進後巷'); log('兩個守關兵跑過來：「軍爺，後巷今晚有動靜。您帶我們去！」（1 小時內進後巷）', 'bad');
    return;
  }
  // 在役的人在後巷：守關兵不搜自己人
  if (live && wlIn() && inAlley(P.x, P.y)) { rs0(n, false); log('守關兵衝進後巷突查鬼市，見你是白虎軍的人，沒攔你。', 'sys'); return; }
  return rs0(n, live);
}; }
function bhLeadCatch() {
  bhDrop(e => e._lead);
  bhSpawn('bh_salt', P.x - 2, P.y);
  const X = milS(); if (!X.wo || X.wo.op !== 'smuggle') { X.wo0 = X.wo; X.wo = { op: 'smuggle', at: 1, st: 'come', lead: 1 }; }
  else X.wo.st = 'come';
}
// 帶隊突查抓到的不是派的軍令：交差時給聲望不算件數
{ const d0 = bhDone; bhDone = function (op, rep) { const X = milS(), o = X.wo; if (o && o.lead) { X.wo = X.wo0 || null; delete X.wo0; if (rep) facRep('warlord', 1, '帶隊突查'); UI.refresh(); return; } d0(op, rep); }; }

/* ---------- 背著封貨的人：身上畫一個捆著繩子、貼紅封條的貨包（接在 act.js 頭上記號後面） ---------- */
{ const am0 = actMarks; actMarks = function (e, sx, dy, now) {
  if (e.k === 'npc' && DEF[e.def] && DEF[e.def].pack && !e.dead) { const x = sx + (e.fx > 0 ? 1 : 9), y = dy + 6; R(vg, OUT, x - 1, y - 1, 8, 9); R(vg, '#d8d2c4', x, y, 6, 7); R(vg, '#f0ece4', x, y, 5, 2); R(vg, '#8a7a5a', x, y + 3, 6, 1); R(vg, '#b5382c', x + 2, y + 2, 2, 3); }
  return am0(e, sx, dy, now);
}; }

/* ---------- 地圖：東門外的稅箱、關樓前的白虎旗與隊列的空位（接在 map_guandao.js 等的 build 後面） ---------- */
{ const b0 = MAPS.guandao.build; MAPS.guandao.build = function () { b0(); OB[K(...BH_BOX)] = O.TAXBOX; OB[K(...BH_BANNER)] = O.BHFLAG; OB[K(...BH_SLOT)] = O.FOOT; }; }
Object.assign(ODEF[O.TAXBOX], {
  use() { const X = S.mil, sh = X && X.sh; UI.info('稅箱', sh ? `這一班第 ${Math.min(sh.i + 1, sh.n)}／${sh.n} 位，箱裡 ${sh.tax} 兩（定額 ${BH.CHECK.quota}）。` : X && X.wo && X.wo.op === 'tax' ? '站到稅箱南邊那一格就開班。' : ODEF[O.TAXBOX].t); },
  hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; }
});
Object.assign(ODEF[O.BHFLAG], { use() { UI.info('白虎旗', ODEF[O.BHFLAG].t); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });

/* ---------- 頭上的按鈕：守關老卒、里正「投白虎軍」；白虎伍長也管 ---------- */
Object.assign(HB, { bh: ['f_bh', '投白虎軍'], bh_tax: ['ui_coin', '照章抽稅'], bh_search: ['bag', '搜'], bh_extort: ['a_attack', '刁難多收'], bh_bribe: ['ui_coin', '收錢放行'], bh_pass: ['a_retreat', '放行'],
  bh_seize: ['a_attack', '拿下'], bh_sbribe: ['ui_coin', '收錢放人'], bh_bring: ['dogtag', '押回去'], bh_cbribe: ['ui_coin', '收錢放人'], bh_free: ['a_retreat', '放他走'],
  dr_go: ['w_spear', '跟他走'], dr_buy: ['ui_coin', '買替'], dr_run: ['a_retreat', '跑'], dr_fine2: ['ui_coin', '亮出軍籍'], dr_law: ['ui_talk', '照規矩'] });
const BH_DESK = ['np_ding', 'np_zhou', 'bh_wu'];
{ const to0 = talkOpts;
  talkOpts = function (e, sub, atk) {
    const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !BH_DESK.includes(e.def)) return o;
    const X = milS(), i = o.findIndex(x => x.act === 'gift' || x.act === 'crime');
    o.splice(i < 0 ? o.length : i, 0, { act: 'bh', label: '投白虎軍', extra: X.wban ? '逃兵・不收' : X.wr < 0 ? '報名、入伍、軍令' : MIL.WRANKS[X.wr] + (wlIn() ? '・在役' : '') + (X.wo ? `・${BH_OPS[X.wo.op][0]}` : '') });
    return o;
  };
}
{ const ip0 = interactPanel;
  interactPanel = function (e, line) { ip0(e, line); if (HEAD && HEAD.e === e && HEAD.on && BH_DESK.includes(e.def)) HEAD.on.bh = function () { bhPanel(e); }; };
}

/* ---------- 白虎軍面板：軍籍、入伍升階、請假退伍、軍令（守關老卒、里正、白虎伍長） ---------- */
function bhPanel(e) {
  const A = milS().aud; if (A && !A.seen && A.f === 'wl') return milAuditPanel(() => bhPanel(e));   // 期滿對帳：先看帳本（V2-KA）
  openPanel({ live: 1, e,
    render() {
      const X = milS(), r = X.wr, d = mDay(), nd = nextDuty(), mine = wlIn(), st = [], acts = [], o = X.wo;
      st.push(['軍階', r < 0 ? '還沒報名' : MIL.WRANKS[r] + (X.wban ? '（逃兵）' : mine ? '・在役' : r >= 1 ? '・退伍' : '')]);
      st.push(['白虎聲望', `${Math.floor(repOf('warlord'))}`]);
      if (mine) {
        st.push(['這一期', X.due ? '服滿了：辦退伍或續役' : `第 ${d - X.termStart + 1}／${MIL.TERM} 日・第 ${X.terms + 1} 期`]);
        st.push(['當值', onLeave() ? `請假中，到第 ${X.leave.to} 日` : nd ? `第 ${nd} 日${nd === d ? (X.roll[d] && X.turned[d] ? '（今天，辦完了）' : '（今天：06:00–08:00 關樓前點卯、交一件軍令）') : ''}` : '—']);
        if (X.awol !== null) st.push(['擅離', `第 ${X.awol + MIL.AWOL_DAYS - 1} 日前回關樓，罰餉一旬、禁閉一日；過了就是逃兵`]);
        st.push(['軍餉', `每 ${MIL.PAY_EVERY} 日 ${MIL.PAY[r]} 兩・下次第 ${X.payNext} 日${X.fine ? `（罰餉 ${X.fine} 旬）` : ''}`]);
        st.push(['軍械坊', `渡陰關軍械坊 ${Math.round(MIL.DISC[r] * 100) / 10} 折`]);
      }
      if (mine && kaPostOn()) st.push(['調防', `${KA_POSTS[X.post.why][3]}，到第 ${X.post.until} 日`]);
      if (X.aud && X.aud.f === 'wl') acts.push(optHTML({ act: 'book', label: '看上一期的帳', extra: `第 ${X.aud.d} 日對的帳` }));
      if (X.cw) st.push(['抓丁', `第 ${X.cw.until} 日前交一件白虎軍令銷案`]);
      st.push(['功績', `軍令 ${X.worders} 件・查貨上評 ${X.wtop} 次・這一期稅銀 ${X.wtax}／${BH.CHECK.seasonTax} 兩`]);
      if (r < 0) acts.push(optHTML({ act: 'join', label: '報名當民伕', extra: bhWhy(0) || '不簽約、不當值、不領餉；可以接守稅卡', dis: !!bhWhy(0) }));
      if (r >= 0 && !mine) { const w = bhWhy(1); acts.push(optHTML({ act: 'enlist', label: r >= 1 ? `再入伍（${MIL.WRANKS[r]}）` : '入伍：營兵', extra: w || `一期 ${MIL.TERM} 日・發${gearFor(Math.max(1, r)).map(id => ITEMS[id].n).join('、')}`, dis: !!w })); }
      if (mine && r < 4) { const w = bhWhy(r + 1); acts.push(optHTML({ act: 'promote', label: `升${MIL.WRANKS[r + 1]}`, extra: w || `軍餉 ${MIL.PAY[r + 1]} 兩${r + 1 === 3 ? '・另發鐵盔' : ''}`, dis: !!w })); }
      if (mine) {
        if (X.due) acts.push(optHTML({ act: 'renew', label: '續役', extra: `再簽一期 ${MIL.TERM} 日` }), optHTML({ act: 'discharge', label: '退伍', extra: `退伍銀 ${MIL.DISCHARGE[r] * X.tn} 兩・繳回制式裝備` }));
        else if (onLeave()) acts.push(optHTML({ act: 'unleave', label: '銷假' }));
        else { const w = milLeaveWhy(); acts.push(optHTML({ act: 'leave', label: '請假', extra: w || `${MIL.LEAVE.days} 日・不當值`, dis: !!w })); }
        if (r >= 2) { const f = MIL.SWAP.find(id => X.gear[id]); if (f) acts.push(optHTML({ act: 'swap', label: '換兵器', extra: `${ITEMS[f].n} → ${ITEMS[MIL.SWAP[(MIL.SWAP.indexOf(f) + 1) % 3]].n}` })); }
      }
      ytExtra(st, acts, 'wl');
      let ord = '';
      if (o && !o.lead) {
        const face = o.op === 'catch' ? `<img src="${faceURL(DEF['bh_des' + o.at].look)}" alt="" style="width:64px;height:64px;image-rendering:pixelated;float:left;margin-right:8px;border:1px solid var(--line)">` : '';
        ord = `<div class="dt-h"><b>手上的白虎軍令：${BH_OPS[o.op][0]}</b></div><p class="note">${face}${esc(bhNote(o))}</p><div class="acts">${optHTML({ act: 'drop', label: '繳回軍令', cls: 'danger', extra: '不算數', dis: !!X.sh })}</div>`;
      } else if (r >= 0 && !X.wban) ord = '<div class="dt-h"><b>白虎軍令</b><small>一次一件，辦完當場交差</small></div><div class="acts">' + Object.keys(BH_OPS).map(op => { const w = bhOrdWhy(op); return optHTML({ act: 'take', arg: op, label: BH_OPS[op][0], extra: w || (op === 'tax' ? '東門外站一班・聲望 +1～3' : `聲望 +${BH.OP_REP[op]}・${BH_OPS[op][1].split('。')[0]}`) + `・${wjmMealText(op)}`, dis: !!w }); }).join('') + '</div>';
      const head = `<p class="note">${esc(DEF[e.def].n)}${e.def === 'np_zhou' ? '從公案底下抽出一本白虎軍的名冊。白虎軍在渡陰關，點卯在關樓前。' : '翻開白虎軍的名冊。'}用王法，不看善惡；正式兵只能在一邊。</p>`;
      return { title: `白虎軍<small>${esc(DEF[e.def].n)}・${esc(DEF[e.def].role)}</small>`, cls: 'wide',
        body: `${head}<div class="stats qst">${st.map(([a, b]) => `<div><span>${a}</span><b>${esc(String(b))}</b></div>`).join('')}</div>${wjmGateHTML(mine ? r + 1 : r >= 0 ? 1 : 0, 'wl')}${acts.length ? `<div class="acts">${acts.join('')}</div>` : ''}${ord}` };
    },
    on: { join() { bhJoin(); }, enlist() { bhEnlist(); }, promote() { bhPromote(); }, renew() { milRenew(); }, discharge() { milDischarge(); }, leave() { milLeave(); }, unleave() { milUnleave(); }, swap() { milSwap(); },
      ...YT_ON, take(op) { bhTake(op); }, drop() { bhOrdDrop(); }, book() { milAuditPanel(() => bhPanel(e)); } } });
}

/* ---------- 說明：接在「破曉營與從軍」那一頁 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), pg = p.find(x => x[0] === '破曉營與從軍');
  if (pg) pg[1] += kv([
    ['白虎軍', `${DEF.np_ding.n}（關樓）、${DEF.np_zhou.n}（灰窯鎮衙）頭上「投白虎軍」：民伕 → 營兵（聲望 10、交一件軍令）→ 伍長（25、稅卡上評）→ 什長（45、一期稅銀 300 兩）；不看善惡`],
    ['白虎軍令', '當值日 06–08 站上關樓前隊列的空位點卯。守稅卡（東門外，過路人頭上四選）、緝私（夜裡帶兩個兵）、抓逃兵；收錢放行、剋扣都記惡；軍械坊九折起。' + wjmPayText],
    ['抓丁', `不是兵、在渡陰關或灰窯鎮被盤查：跟他走當民伕／${BH.BUYOUT} 兩買替／跑（算拒捕）`]]);
  return p;
}; }
