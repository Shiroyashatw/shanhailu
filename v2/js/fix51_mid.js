'use strict';
/* V2-E1 中後期收尾（docs/specs/batch51/b51_E1.md）：大賽按 ✕ 算認輸、從軍的伙食錢與滿勤銀、軍令牌與升階條件、種族的閒話／招呼／開局、
 * 放餌、第一塊礦、剛馴的坐騎還沒養熟、骰寶桌面可點與湊廿一的同桌、家宅佈置、傷兵要送多遠。字首 wj（這支用 wjm）。
 * E2：伙食錢、滿勤銀、升階條件五軍都有（破曉、白虎、玄武、青龍、朱雀），伙食錢一天最多領兩件；傷兵送得遠的加錢。
 * 存檔只在用到時才寫：S.mil.wjM（哪個軍日、領過幾件伙食錢）、S.mil.wjR（點卯連到幾次）、S.mil.wjB（這一期領過幾回滿勤）、S.guide.ev.mined、P.wjG（開局的本族小東西給過了）、坐騎 xr.wj（馴成的時刻）。 */

/* ---------- 1 大賽：比到一半按 ✕ 或點外面，先問，離場算認輸 ---------- */
// 正在比的那一場：g 玩法、done 結果往回報、live 還沒報
let WJM_CUP = null;
// 勝負定了沒（畫面還在演也算定了：這時離開不算認輸）
const WJM_FIN = { hq: () => CUPH.fin, jiaodi: () => BJDA.done, bingshi: () => BCUA.done, cric: () => CNQ.fin, cock: () => CXK.fin, foot: () => CUPR.fin || CUPR.mi < 0, race: () => CUPR.fin };
for (const g in WJM_FIN) for (const k of ['cupDuel', 'cupRun']) {
  const F0 = BX.G[g][k]; if (!F0) continue;
  BX.G[g][k] = function (who, done, ctx, fix) {
    const C = WJM_CUP = { g, k, live: 1, done }; return F0.call(this, who, (r) => { if (!C.live) return; C.live = 0; if (done) done(r); }, ctx, fix);
  };
}
const wjmCupOn = () => !!(WJM_CUP && WJM_CUP.live && WJM_CUP.done && !WJM_FIN[WJM_CUP.g]());
function wjmCupQuit() {
  const C = WJM_CUP; if (!wjmCupOn()) return; C.live = 0;
  if (C.g === 'hq') Object.assign(CUPH, { fin: -1, done: true, cb: null });
  else if (C.g === 'jiaodi') Object.assign(BJDA, { done: true, cup: null });
  else if (C.g === 'bingshi') Object.assign(BCUA, { done: true, ph: 'done', cup: null });
  else if (C.g === 'cric') Object.assign(CNQ, { fin: -1, done: true, cb: null });
  else if (C.g === 'cock') Object.assign(CXK, { fin: -1, done: true, cb: null });
  else Object.assign(CUPR, { fin: 1, cb: null });
  log('你半途離場，這一場算認輸。', 'bad');
  C.done(C.k === 'cupRun' ? rcOrder(CUPR.st).filter(i => i !== CUPR.mi).concat([CUPR.mi]) : false);
  closePanel(); UI.refresh();
}
{ const C0 = casOpenPanel; casOpenPanel = function (def) {
  if (def && (def.boxi && def.boxi.g === 'hq' || def.cupDuel && WJM_CUP && WJM_CUP.g === 'hq')) def.nokbd = 1;   // 划拳的數字鍵是出幾根手指，鈕上不標數字
  if (!def || !(def.cupDuel || def.cupRun)) return C0.apply(this, arguments);
  const R0 = def.render, D0 = def.draw, K0 = def.key, nk = def.nokbd; let T = 0;
  // 平常不動 draw：擲石放開空白鍵那段認的是 PANEL.draw 這個函式
  const hold = function (g, W, H) { return D0.call(this, g, W, H, T); };
  // 問的時候畫面停住；回來把停掉的時間補回去，免得一下子追好幾步
  const back = () => {
    const d = performance.now() - T; T = 0; def.nokbd = nk; def.draw = D0;
    for (const A of [CUPR, BJDA, BCUA]) if (A.last) A.last += d; if (BCUA.wait) BCUA.wait += d; for (const A of [CUPH, CNQ, CXK, CUPR]) if (A.t0) A.t0 += d;
    renderPanel();
  };
  def.bye = () => { if (!T && !wjmCupOn()) return false; if (!T) { T = performance.now(); def.nokbd = 0; def.draw = hold; renderPanel(); } return true; };
  def.render = function () {
    const r = R0.apply(this, arguments); if (!T || !r) return r;
    return Object.assign(r, { body: (/<canvas[\s\S]*?<\/canvas>/.exec(r.body) || [''])[0] + `<p class="note bxres">現在離場算認輸，${def.cupRun ? '這一趟記最後一名' : '這一場記對手贏'}。</p>`
      + `<div class="row">${optHTML({ act: 'wjstay', label: '繼續比', cls: 'hot' })}${optHTML({ act: 'wjquit', label: '認輸離場', cls: 'danger' })}</div>` });
  };
  def.key = function (c) { if (!T) return K0 ? K0.apply(this, arguments) : false; if (/^(Digit|Numpad)[12]$/.test(c)) return false; if (/^(Escape|Enter|NumpadEnter)$/.test(c)) back(); return true; };
  Object.assign(def.on || (def.on = {}), { wjstay: back, wjquit: wjmCupQuit });
  return C0.apply(this, arguments);
}; }

/* ---------- 2 從軍：每件軍令的伙食錢、點卯連續到齊的滿勤銀 ---------- */
// 五軍的軍令都在這張表：短的 8、一般 10、要走遠路的 15
const WJM_PAY = { tag: 8, night: 10, clear: 10, patrol: 15, convoy: 15, catch: 8, tax: 10, smuggle: 10,
  shovel: 8, fire: 10, snow: 15, cart: 15, gear: 8, ship: 8, sea: 10, beast: 10, drill: 8, well: 10, depot: 10, road: 15 }, WJM_MEALS = 2, WJM_FULL = { every: 5, pay: 20, max: 2 };
const wjmPayText = `每件軍令交差當場補伙食錢 8 到 15 兩，一天最多領 ${WJM_MEALS} 件；點卯連到 ${WJM_FULL.every} 次另給 ${WJM_FULL.pay} 兩，一期最多 ${WJM_FULL.max} 回`;
// 今天領過幾件（照軍日算，五軍合計）
const wjmMeals = () => { const M = milS().wjM; return M && M[0] === mDay() ? M[1] : 0; };
const wjmMealText = (op) => (wjmMeals() >= WJM_MEALS ? '今日伙食錢已領滿' : `伙食錢 ${WJM_PAY[op]} 兩`);
function wjmMeal(op, who) {
  const n = WJM_PAY[op], k = wjmMeals(); if (!n) return; if (k >= WJM_MEALS) return log('今日伙食錢已領滿，這件只記功。', 'sys');
  milS().wjM = [mDay(), k + 1]; P.gold += n; log(`${who}數了 ${n} 兩伙食錢給你。`, 'good'); UI.refresh();
}
{ const F0 = ordDone; ordDone = function (op) { const r = F0.apply(this, arguments); wjmMeal(op, '軍需官'); return r; }; }
// 白虎軍：收錢放人、放走的（聲望 0）和帶隊突查（不是派的軍令）沒有伙食錢
{ const F0 = bhDone; bhDone = function (op, rep) { const o = milS().wo, r = F0.apply(this, arguments); if (rep && !(o && o.lead)) wjmMeal(op, '守關老卒'); return r; }; }
// 外區三軍：辦成的才有，敷衍的沒有
{ const F0 = ytEnd; ytEnd = function (res) { const o = ytX().yo, r = F0.apply(this, arguments); if (o && res === 'ok') wjmMeal(o.op, '營裡的伍長'); return r; }; }
// 點了一次卯（mil.js、mil_dark.js、mil_bh.js、mil_out.js 記到那一刻叫）
function wjmRoll() {
  const X = milS(); X.wjR = (X.wjR || 0) + 1; if (X.wjR < WJM_FULL.every) return;
  const B = X.wjB && X.wjB[0] === X.termStart ? X.wjB : (X.wjB = [X.termStart, 0]); if (B[1] >= WJM_FULL.max) return;
  X.wjR = 0; B[1]++; P.gold += WJM_FULL.pay; log(`點卯連著 ${WJM_FULL.every} 次都到，滿勤銀 ${WJM_FULL.pay} 兩。`, 'good');
}
{ const F0 = missDuty; missDuty = function (why) { if (/點卯/.test(why)) delete milS().wjR; return F0.apply(this, arguments); }; }
{ const F0 = milEnlist; milEnlist = function () { if (!milS().svc) delete milS().wjR; return F0.apply(this, arguments); }; }
{ const F0 = bhEnlist; bhEnlist = function () { if (!milS().svc) delete milS().wjR; return F0.apply(this, arguments); }; }
{ const F0 = ytEnlist; ytEnlist = function () { if (!milS().svc) delete milS().wjR; return F0.apply(this, arguments); }; }

/* ---------- 3 軍令牌：圖示下有名字；點一格看內容，再點一次才領 ---------- */
const wjmOpSel = (pn) => (MIL_OPS[pn.wjOp] ? pn.wjOp : Object.keys(MIL_OPS)[0]);
function wjmOps(pn) {
  const s = wjmOpSel(pn), w = ordWhy(s);
  return `<div class="wjm-ops">${Object.keys(MIL_OPS).map(op => { const no = ordWhy(op);
    return `<div>${cellsHTML([{ ic: icoURL(MIL_OP_IC[op]), n: MIL_OPS[op][0], tip: no ? `<span class="bad">${esc(no)}</span>` : '', br: '+' + MIL.OP_REP[op], act: 'op', arg: op, sel: op === s, dim: !!no }], 0)}<small>${MIL_OPS[op][0]}</small></div>`; }).join('')}</div>`
    + `<div class="gbar"><div class="gb-i"><img src="${icoURL(MIL_OP_IC[s])}" alt=""></div><div class="gb-t"><b>${MIL_OPS[s][0]} <small>破曉聲望 +${MIL.OP_REP[s]}・${wjmMealText(s)}</small></b><span${w ? ' class="bad"' : ''}>${esc(w ? w + '。' : MIL_OPS[s][1])}</span></div>`
    + `<div class="acts">${optHTML({ act: 'take', arg: s, label: '領下', dis: !!w })}</div></div>`;
}
function wjmOpPick(pn, op) { if (pn.wjOp === op && !ordWhy(op)) return ordTake(op); pn.wjOp = op; }
function wjmOpKey(pn, c) {
  const L = Object.keys(MIL_OPS), d = c === 'ArrowLeft' || c === 'KeyA' ? -1 : c === 'ArrowRight' || c === 'KeyD' ? 1 : 0; if (milS().ord) return false;
  if (d) pn.wjOp = L[(L.indexOf(wjmOpSel(pn)) + d + L.length) % L.length]; else if (c === 'Enter' && pn.wjOp && !ordWhy(pn.wjOp)) ordTake(pn.wjOp); else return false;
  renderPanel(); return true;
}

/* ---------- 4 升階的條件：全部列出，做到的打勾 ---------- */
function wjmGates(r, f = 'dawn') {
  const X = ytX(), A = YT_A[f], rep = Math.floor(repOf(ytFac(f))), n0 = A ? A.n : f === 'wl' ? '白虎軍' : '破曉', R = (n) => [rep >= n, `${n0}聲望 ${n}（現在 ${rep}）`];
  const term = (n) => [X.terms >= n, `服滿 ${n} 期（現在 ${X.terms} 期）`], free = [(P.wanted || 0) < 2, '沒被通緝'];
  // 隊正：五軍同一道門檻（mil_out.js ytCapWhy）
  if (r === 4) return [R(YT.REP[4]), term(YT.TERMS[4]), [(X.s3[f] || 0) >= YT.S3, `當什長時交 ${YT.S3} 件軍令（現在 ${X.s3[f] || 0} 件）`]];
  if (A) return r === 1 ? (X.yr[f] >= 1 ? [] : [R(YT.REP[1]), [X.yn[f] >= 1, `交過一件${n0}令`], free])
    : r === 2 || r === 3 ? [R(YT.REP[r]), [X.ym[f] >= YT.MERIT[r], `軍功 ${YT.MERIT[r]}（現在 ${X.ym[f]}）`], term(YT.TERMS[r])] : [];
  if (f === 'wl') return r === 1 ? (X.wr >= 1 ? [] : [R(10), [X.worders >= 1, '做過一件白虎軍令'], free])
    : r === 2 ? [R(25), [!!X.wtop, '守稅卡拿過一次上評']] : r === 3 ? [R(45), [!!X.wseason, `一期內稅卡收足 ${BH.CHECK.seasonTax} 兩（這一期 ${X.wtax} 兩）`]] : [];
  if (r === 1) return X.rank >= 1 ? [] : [R(10), [K_ORDER.indexOf(kTier(P.karma)) >= 2, '善惡平常以上'], [X.orders >= 1, '做過一件軍令']];
  if (r === 2 || r === 3) return [R(r === 2 ? 25 : 45), [termsHave() >= r - 1, `服滿 ${r - 1} 期（現在 ${termsHave()} 期）`], r === 2 ? [!!X.top, '守線拿過一次上評'] : [!!X.tide3, '守住過一次獸潮全三波']];
  return [];
}
const wjmGateHTML = (r, f) => { const L = wjmGates(r, f); return L.length ? `<div class="wjm-gate"><b>${r === 1 ? '入伍' : `升${MIL.RANKS[r]}`}要：</b>${L.map(([ok, t]) => `<span class="${ok ? 'ok' : ''}">${ok ? '✓' : '✗'} ${esc(t)}</span>`).join('')}</div>` : ''; };
document.head.insertAdjacentHTML('beforeend', `<style>
.wjm-ops { display: flex; flex-wrap: wrap; gap: 10px; } .wjm-ops > div { display: grid; justify-items: center; gap: 3px; min-width: 60px; } .wjm-ops small { font: 13px var(--f-ui); color: var(--paper); }
.wjm-gate { display: flex; flex-wrap: wrap; gap: 4px 16px; font: 14px/1.5 var(--f-ui); color: var(--muted); } .wjm-gate b { color: var(--paper); } .wjm-gate .ok { color: var(--good); }
</style>`);

/* ---------- 5 種族：鎮民看得出你是誰（閒話、招呼） ---------- */
// 情境：rain 雨、cold 冷、hot 熱、load 扛得重、night 夜裡、wild 山裡鎮外、ride 騎著坐騎、gear 有機關；any 隨時；warm 熟人（好感 30 以上）
const WJM_SAY = {
  fox: { night: ['走夜路不提燈？狐民的眼睛真好使。', '天黑成這樣，你還看得清我的臉？'], cold: ['尾巴往脖子上一圍，比我這條圍巾暖吧。'], any: ['你耳朵剛才動了一下，我看見了。', '跟狐民講價，我先認一半輸。'],
    warm: ['夜路有你帶頭，燈油都省了。', '尾巴又梳過了？今天特別蓬。'] },
  kuafu: { load: ['這一擔換我，要分三趟挑。', '揹這麼多還走得動，借我兩分力氣吧。'], hot: ['夸父怕熱是真的啊？來，站簷下涼快。'], any: ['進門當心頭，上回那根樑就是這樣歪的。', '站你旁邊正好遮日頭。'],
    warm: ['飯多煮了一鍋，就知道你會來。', '重的先擱著，等你來我就省腰了。'] },
  baimin: { ride: ['牲口馱著你，腳步都輕了。', '沒見你拉韁繩，牠怎麼知道往哪走？'], cold: ['下雪天你往雪地一站，我差點沒看見。'], any: ['我家那頭驢見誰都踢，就不踢你。', '白頭髮在日頭底下會發亮，真好看。'],
    warm: ['幫我問問我家的驢，今天怎麼不吃草。', '你一來，巷口的狗都坐好了。'] },
  yanhuo: { cold: ['站你旁邊就不冷了，多站一會。', '天這麼冷，你手心還是燙的？'], rain: ['下雨了，快進來，你們淋不得。'], any: ['灶上那鍋滾著，你敢空手端？', '你這頭髮，夜裡看著像一盞燈。'],
    warm: ['冬天就盼你來串門子，省我兩根柴。', '爐邊的位子給你留著，別人坐我都不讓。'] },
  yumin: { rain: ['翅膀別淋濕了，屋簷下站一站。', '下雨天你走得慢，拿把傘再走。'], load: ['這麼重，羽民哪揹得慣，歇一歇。'], any: ['你走到我背後，我一點聲音都沒聽見。', '翅膀收著累不累？我看著都痠。'],
    warm: ['又輕手輕腳的，這回我可聽見了。', '曬場那根羽毛是你的吧？我收著呢。'] },
  qigong: { gear: ['這機關你看一眼就懂了吧？', '你那隻手轉起來，會不會夾到袖子？'], night: ['夜裡先閉哪一隻眼？還是一起閉？'], any: ['三隻眼睛一起看我，我都不敢說謊了。', '門軸吱吱叫，你聽著是不是手癢？'],
    warm: ['我家門閂又卡了，就等你來。', '上回你調的那顆鈕，到現在都沒鬆。'] },
  maomin: { wild: ['進山有你在，連哪棵樹有果子都問得到。', '山路這麼滑，你走得跟平地一樣。'], rain: ['淋濕了可難乾，來，布給你。'], cold: ['手背都長毛，冬天省了一副手套吧。'], any: ['臉邊那圈毛，摸起來是不是很軟？'],
    warm: ['後山的筍冒頭了，等你一起去挖。', '給你留了把梳子，齒寬的，不打結。'] }
};
// 本族的地方：當你是自己人（一個人一天說一次）
const WJM_HOME = {
  fox: ['回來啦，門沒閂。', '自家人，話不用拐彎。', '山上的果子又紅了一輪。'], kuafu: ['回來了？鍋裡還有。', '自家人，門框給你墊高了。', '外頭熱吧，這裡涼快。'],
  baimin: ['回來就好，牲口先牽去喝水。', '自家人，價錢照實說。', '外頭的獸聽你的話嗎？'], yanhuo: ['回來了？手伸過來烤烤。', '自家人，熱水是滾的。', '外頭濕氣重，坐裡面。'],
  yumin: ['回來了。風，正好。', '自家人。輕輕坐。', '外頭的路，重吧。'], qigong: ['回來了？先上點油。', '自家人，工具隨便拿。', '外頭的門軸都是歪的吧？'], maomin: ['回來啦，背上又沾草籽了。', '自家人，筍自己拿。', '外頭睡得慣嗎？樹還在。'] };
function wjmCtx(c) {
  const wx = outdoors() ? SHL_TIME.weatherHere(S.t) : 'clear', L = [];
  if (mountRiding()) L.push('ride'); if (carryNow() / carryCap() > .7) L.push('load');
  if (c.rain || /rain|downpour/.test(wx)) L.push('rain'); if (c.cold || c.snow) L.push('cold'); if (c.hot) L.push('hot'); if (isNight()) L.push('night');
  if (outdoors() && !inTown(P.x, P.y)) L.push('wild'); if (mapId() === 'qigong' || P.inv.some(it => /^qg_/.test(it.id))) L.push('gear');
  return L;
}
// 這個人此刻看著你會說的（同族不說，那是 race_folk.js 自己的話）
function wjmSay(e, c) {
  const B = WJM_SAY[P.race]; if (!B || raceOf(e) === P.race) return [];
  const hit = wjmCtx(c || {}).flatMap(k => B[k] || []); return hit.concat((e.aff || 0) >= 30 ? B.warm : B.any);
}
{ const F0 = lnLines; lnLines = function (e, c) {
  const L = F0.apply(this, arguments); if (!P.race || !Array.isArray(L) || lnMute(e) || lnKid(e) || childIs(e) || P.wanted || P.karma <= -30) return L;
  const said = lnS().said, last = LN_LAST.get(e), X = wjmSay(e, c).filter(s => s !== last && (said[s] || 0) < LN.SAID); if (!X.length) return L;
  // 照人與日子輪兩句，合起來約佔兩成
  const i0 = strH(e.def + '|' + day() + '|' + Math.floor(S.t / 180)), n = Math.min(2, X.length), w = Math.max(1, Math.round(L.reduce((a, x) => a + x.w, 0) * .25 / n));
  return L.concat(X.map((_, i) => X[(i0 + i) % X.length]).slice(0, n).map(raw => ({ s: raw, raw, w, ctx: 1 })));
}; }
{ const G0 = greetLine; greetLine = function (e) {
  const g = G0.apply(this, arguments), H = P.race && WJM_HOME[P.race]; if (!H || !e || e.k !== 'npc' || P.wanted || P.karma <= -30 || !xiAtHome() || childIs(e) || lnMute(e) || /^（/.test(g) || (XI_HI && g.includes(XI_HI)) || e.wjH === day()) return g;
  e.wjH = day(); return H[strH(e.def + day()) % H.length] + g;
}; }

/* ---------- 6 種族開局：羽民有遮就不慢、四族的小東西或好處 ---------- */
// 蓑衣斗笠、水衣、傘：race.js xiCond 用
const wjmDry = () => !!P && (zdCoat() || (P.eq && P.eq.head === 'dsx_shuiyi') || umbOn());
const WJM_GIFT = { baimin: [['zq_lasso', 1], ['soybean', 3]], qigong: [['qg_snare', 1]] };
function wjmGift() { const G = WJM_GIFT[P.race]; if (!G || P.wjG) return; P.wjG = 1; for (const [id, n] of G) addItem(id, n); }
{ const N0 = newGame; newGame = function () { const r = N0.apply(this, arguments); wjmGift(); return r; }; }
{ const F0 = xiPanel; xiPanel = function () { const r = F0.apply(this, arguments), on = PANEL && PANEL.on, ok = on && on.ok; if (ok) on.ok = function () { const x = ok.apply(this, arguments); wjmGift(); return x; }; return r; }; }
// 厭火人：發冷那一級當沒事（寒顫以上照舊）
{ const F0 = stageOf; stageOf = function (k, v) { const g = F0.apply(this, arguments); return k === 'cold' && g.id === 'chilly' && P && P.race === 'yanhuo' ? SHL_DATA.SURVIVAL_STAGES.cold[0] : g; }; }
// 毛民：沒生火，疲累恢復也不打折
{ const F0 = sleepInfo; sleepInfo = function () { const r = F0.apply(this, arguments); if (!r.lit && xiIs('maomin')) r.rec /= CP.NOFIRE_REC; return r; }; }

/* ---------- 10 餌：背包裡看得到「放下引牠」 ---------- */
function wjmBait(it) { const e = outdoors() && it && zqHere(), c = e && ZQ_CATCH[e.zq]; return !!c && c.bait === it.id && !e.fl && mdist(e, P) <= 12; }

/* ---------- 11 第一塊礦：真的挖過才算（挖墳也長挖掘的熟練） ---------- */
{ const F0 = gatherYield; gatherYield = function (d) { const r = F0.apply(this, arguments); if (gdLive() && d && d.kind !== 'herb' && r > 0) gX().ev.mined = 1; return r; }; }
// 舊存檔沒記：有挖掘的熟練、又沒挖過墳的，當他挖過
const wjmDug = () => { const s = S.grave || (typeof gv === 'function' ? gv() : null), any = (L) => (L ? Object.values(L) : []).some(r => r && r.dug); return !!s && (any(s.yard) || any(S.npc && S.npc.graves)); };
const wjmMined = () => gdEv('mined') || (gdProf('kuang') && !wjmDug());

/* ---------- 13 剛馴的坐騎：頭三天還沒養熟 ---------- */
const WJM_RAW = { days: 3, mul: .8, balk: .01 };
const wjmRaw = (X) => !!X && X.wj !== undefined && S.t - X.wj < WJM_RAW.days * 1440;
{ const F0 = mtStat; mtStat = function (n) {
  const v = F0.apply(this, arguments); if (!wjmRaw(xrCur())) return v;
  if (n === 'time') return Math.round(v / WJM_RAW.mul * 1000) / 1000; if (n === 'gap' || n === 'anim') return Math.round(v / WJM_RAW.mul);
  return n === 'spd' ? v * WJM_RAW.mul : n === 'cap' ? Math.round(v * WJM_RAW.mul) : v;
}; }
{ const F0 = xrFear; xrFear = function (X) { const f = F0.apply(this, arguments); return !wjmRaw(X) ? f : f ? [f[0] * 1.5, f[1]] : [WJM_RAW.balk, `${S.mount.n}還沒養熟，甩著頭不肯走。`]; }; }
{ const F0 = zqGain; zqGain = function (k, n) {
  const r = F0.apply(this, arguments), X = xrCur(); if (X) { X.wj = S.t; log(`${n}還沒養熟：頭 ${WJM_RAW.days} 天走得慢、馱得少，容易鬧脾氣。之後就跟驛站的馬一樣聽話。`, 'sys'); } return r;
}; }
{ const T0 = TIPS.mount; TIPS.mount = function () { const r = T0.apply(this, arguments), X = xrCur(); if (r && wjmRaw(X)) r.now += `\n還沒養熟：腳程、載重打八折，再 ${tDur(X.wj + WJM_RAW.days * 1440 - S.t)}就好。`; return r; }; }

/* ---------- 14 賭桌：骰寶桌面點得到；湊廿一真的有人同桌 ---------- */
// 桌面上點的是哪一塊（座標照 art_boxi.js bxDrawSicbo）；籌碼賽的畫布下面多一排座位，桌面只有上半 230
function wjmSicAt(x, y, W, H) {
  if (y >= 50 && y <= 140) return x >= 50 && x <= 200 ? 'small' : x >= W - 200 && x <= W - 50 ? 'big' : '';
  const w = (W - 120) / 14, i = Math.floor((x - 60) / w); return y >= H - 78 && y <= H - 38 && i >= 0 && i < 14 && x - 60 - i * w <= w - 6 ? 's' + (i + 4) : '';
}
const wjmSicOf = (ev) => {
  const c = ev.target, pn = PANEL; if (!(c instanceof HTMLCanvasElement) || !c.classList.contains('casv') || !pn || !pn.on || !pn.on.pick) return '';
  const chip = pn.cupChip && CUP[CUPA.id] && CUP[CUPA.id].game === 'sicbo'; if (!chip && !(pn.boxi && pn.boxi.g === 'sicbo')) return '';
  const r = c.getBoundingClientRect(), W = +c.dataset.w, H = +c.dataset.h; return wjmSicAt((ev.clientX - r.left) * W / r.width, (ev.clientY - r.top) * H / r.height, W, chip ? 230 : H);
};
document.addEventListener('pointerdown', (ev) => { const p = wjmSicOf(ev); if (p) { PANEL.on.pick(p); renderPanel(); } });
document.addEventListener('pointermove', (ev) => { const c = ev.target; if (c instanceof HTMLCanvasElement && c.classList.contains('casv') && PANEL && (PANEL.boxi || PANEL.cupChip)) c.style.cursor = wjmSicOf(ev) ? 'pointer' : ''; });
// 三家各有下注的習慣：穩的押得少、衝的押得大、怕輸的押最小
const WJM_BET = { steady: [2, 3], rash: [4, 5], timid: [2, 2] }, WJM_HAB = { steady: '押得穩', rash: '押得衝', timid: '押得小' };
{ const F0 = casSeatNew; casSeatNew = function () { const s = F0.apply(this, arguments), b = WJM_BET[s.style]; if (b) s.bet = clamp(s.bet, b[0], b[1]); return s; }; }
// 你不在屋裡看著的時候，客人已經坐定了（本來要從鎮上另一頭走過來，常常一整晚都是空位）；換人時從門口進來
{ const F0 = casSeatTake; casSeatTake = function (i) {
  const r = F0.apply(this, arguments), e = casEnt(casX().seats[i]); if (!e || !e.casSeat) return r;
  const see = inRoom('dy_dice'), inn = inRoom('dy_dice', e.x, e.y), far = !inn && mdist(e, P) > 12;
  if (see && far) placeNear(e, DICE.door[0], DICE.door[1]); else if (!see && (inn || far) && !entAt(...e.casSeat)) { e.x = e.casSeat[0]; e.y = e.casSeat[1]; }
  return r;
}; }
// 桌上現在幾家、各是什麼習慣
function wjmTable() {
  const L = (casX().seats || []).filter(s => s && casSeated(s)); if (!L.length) return '這會兒桌上只有你和莊家。';
  return `同桌${['', '一', '兩', '三'][L.length]}家各打各的：${L.map(s => s.name + (WJM_HAB[s.style] || '')).join('、')}。`;
}

/* ---------- 15 家宅：門牌上直接進屋佈置；傷兵要送多遠 ---------- */
function wjmFurnish(s) {
  headClose();
  if (!homeHere()) {
    const L = homeCells(s, 'in').filter(([x, y]) => passable(x, y) && !entAt(x, y)).map(([x, y]) => [x, y, findPath(null, P.x, P.y, x, y, 8000)]).filter(q => q[2]).sort((a, b) => a[2].length - b[2].length)[0];
    if (!L) return log('進不了屋：門口讓什麼擋著了。', 'bad');
    if (mountRiding()) mountOff(1, 1); passTime(2, {}); if (S.over) return; P.x = L[0]; P.y = L[1]; P._path = null; UI.refresh();
  }
  homeEdit(1);
}
// 這件差事接下以後會送到哪（跟 facq.js fqTake 同一條算式）
const wjmDest = (f, k, B, t) => (t.to && FQ_B[t.to] && FQ_B[t.to].m === B.m ? fqOther(f, B.m, wr('fqto:' + k, day(), 1)) || FQ_B[t.to] : FQ_B[t.to]);
const wjmTo = (f, k, B, t) => { const D = wjmDest(f, k, B, t); return D ? fqWhere({ t: { to: D.id } }) : '—'; };
// 從 [圖, x, y] 走到 [圖, x, y] 大概幾小時：路口寫的時數，加上圖裡走的路（一步兩分鐘）
function wjmHours(a, b) {
  const st = (x, y, u, v) => (Math.abs(x - u) + Math.abs(y - v)) / 30; if (a[0] === b[0]) return st(a[1], a[2], b[1], b[2]);
  const r = wmRoute(a[0], b[0]); if (!r) return 0; let h = r.hours, x = a[1], y = a[2];
  for (const s of r.steps) { const o = wmStepAt(s), k = s.e && (MAPS[s.to].exits || []).find(e => e.to === s.from), t = s.t && FERRY_STOPS[s.t].boat; h += st(x, y, o[0], o[1]); [x, y] = k ? [k.x, k.y] : t || (MAPS[s.to].entry || [0, 0]); }
  return h + st(x, y, b[1], b[2]);
}
// 傷兵送得遠的加錢：超過 10 小時，每滿 10 小時多 8 兩；t 是照這塊牌子換好、報酬算到總數的一份
const WJM_FAR = { h: 10, pay: 8 };
function wjmFarT(f, o, B) {
  const T = FQ_T[o.id], t = fqLocal(o.t, B.m), D = T.kind === 'lead' && t.at && wjmDest(f, o.k, B, t), a = D && fqBoardAt(D); if (!a) return t;
  const h = wjmHours([t.at.m, t.at.x, t.at.y], [D.m, a.x, a.y]); // 期限跟著路程：一天走 12 小時、另留一天（45 小時的路 5 天，不然 2 天內趕不到）
  return h > WJM_FAR.h ? Object.assign({}, t, { pay: (t.pay || T.pay) + Math.floor(h / WJM_FAR.h) * WJM_FAR.pay, days: Math.max(t.days || T.days, Math.ceil(h / 12) + 1) }) : t;
}
const wjmHourText = (h) => { const n = Math.round(h); return n < 1 ? '不到一小時' : n >= 5 && n <= 8 ? `約半天（${n} 小時）` : `約 ${n} 小時`; };
// 傷兵那一類：牌上多一行送到哪、多遠
function wjmFarRow(c, f, B, t) {
  const T = FQ_T[c.q ? c.q.fq : c.o.id], D = T.kind === 'lead' && t.at && (c.q ? FQ_B[t.to] : wjmDest(f, c.o.k, B, t)), a = D && fqBoardAt(D); if (!a) return [];
  return [['送到', `到${MAPS[D.m].name}・${D.n}，${wjmHourText(wjmHours([t.at.m, t.at.x, t.at.y], [D.m, a.x, a.y]))}`]];
}
