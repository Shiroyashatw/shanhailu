'use strict';
/* V2-9G 北山與崑崙的玩（用 9A 博戲的底：boxiGame／boxiSite／boxiRec，記錄、收攤上限、說明頁照它）。畫在 art_boxi_beishan.js。
 * 角抵（鎮北城玄武營校場，15–18 點，教頭在場）：靠手藝。上面一條「重心」條來回晃：他後仰時推、站正時絆、前傾時拉，按對了你得一下，按錯他得一下；
 *   他出招前有半拍的預備（身子一壓、條子停在一格），那半拍裡按對那一格是借力，不按就被他摔。三下兩勝。押酒錢 1–10 兩，贏了拿回兩倍。
 *   三個對手由弱到強；連贏三個（中間沒輸）給玄武軍聲望 1 與「角抵手」的稱呼（鎮北城的人招呼時叫你）。疲累 50 以上：條子晃得快、出手的格子窄、預備的半拍短。
 *   沒腰牌的人：角抵的時辰內城門衛放你進去，只到校場。
 * 冰上擲石（寒淵蔓聯村北邊的冰道，9–17 點，大雪不擲；冰部的擲石手）：靠手藝。各三顆，冰部先擲、你後手；左右鍵修方向、按住空白鍵（或按住滑鼠）蓄力、放開就擲。
 *   石頭在冰上滑、會撞開別的石頭。最後離圈心最近的那顆是誰的誰贏；圈裡沒有石頭算和。冰部不收銀兩，押的是東西（冰鱒、凍海膽、鯨脂、柴：跟換貨的婆子換的那幾樣），
 *   贏了拿回兩份、和了拿回原樣；頭三回贏冰部聲望 +1（跟以物易物同一條帳）。記錄與收攤上限照東西的價錢算成兩。
 * 放鴉賽（三危石屋坪，12–17 點押、17 點一場；鴉衛記名次的人在名次板旁）：借 9A 賽馬那一套（rcRng、rcRun、同一條賠率公式）。十二隻鴉每天出六隻，
 *   看近五場、記名次的人的話、今天峰上的風（sw3Gale：風大時逆風拿手的佔便宜），押獨贏或位置（前二）。押了人不在也照付。
 * 冰釣比大小（單狐冰湖公洞旁，8–17 點；冰釣的老手）：純運氣。各釣一尾，比長短，長的贏 1 賠 1，一樣長算他贏。回收約 91.7%。
 * 鎮北城客店：一張骰寶桌（9A 的骰寶，17–24 點）。划拳等 9D 做成各地通用後，由主線在鎮北客店登記一行（見回報）。
 * 存檔 S.boxi.bei { jd { beat [連贏的對手], title 角抵手, done 給過聲望 }, cu { rep 冰部給過幾次聲望 }, crow { last 結算到哪一天, form {鴉: [近五場]}, bets [{ d, h, t, bet, o }] }, gate 門衛放行過的那天 }，缺了補。
 * 測試：window.BOXI_FIX＝['win'|'lose'|'tie']（角抵、擲石下一局的結果）、[名次表]（放鴉賽下一場）、[[你的寸, 他的寸]]（比大小）；
 *   window.BEI_AUTO＝'smart'|'mash'|'idle'（角抵、擲石不用真的按，照這種按法跑完）；ACT_FAST 下沒給 BEI_AUTO 當 idle。 */
const beiS = () => { const B = bxS(), o = B.bei || (B.bei = {}); if (!o.jd) o.jd = { beat: [], title: 0, done: 0 }; if (!o.cu) o.cu = { rep: 0 }; if (!o.crow) o.crow = { last: -1, form: {}, bets: [] }; if (o.gate === undefined) o.gate = -1; return o; };
const beiAuto = () => window.BEI_AUTO || (!casAnimOn() ? 'idle' : null);
const beiGauss = (r) => (r() + r() + r() - 1.5) / 0.5;   // 大約標準常態
// 場子旁邊的人：時辰到了在、不在就走（照 boxi.js 場子的人那樣）
function beiCrew(map, ids, on) {
  if (mapId() !== map) return;
  for (const id of ids) {
    const e = S.ents.find(x => x.def === id);
    if (on && !e) { const n = mkNpc(DEF[id]); placeNear(n, DEF[id].pos[0], DEF[id].pos[1]); S.ents.push(n); }
    else if (!on && e && !(PANEL && PANEL.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  }
}
const beiNpc = (id, n, role, job, look, pos, lines, fx) => { DEF[id] = { id, n, role, job, temper: 'frank', lvl: 8, look, pos, sched: [[0, pos[0], pos[1], fx || 0]], lines }; AFF_GIFT[id] = GIFT_JOB[job] || GIFT_JOB.drifter; };
// 手藝類的面板共用的一行：押多少的籌
const beiChips = (lo, hi, cur, act) => cellsHTML([1, 2, 5, 10, 20, 50].filter(n => n >= lo && n <= hi).map(n => ({ ic: bxChipURL(n), n: `押 ${n} 兩`, act: act || 'bet', arg: n, sel: n === cur, br: n, dim: P.gold < n })), 0);

/* ================= 角抵 ================= */
const BJD = { tick: 50, mins: 20, fat: 5, tired: 50, bet: [1, 10], pause: 18 };
// 三個對手：spd 重心晃多快（每格幾弧度）、wait 多久出一次招（格）、tell 預備的半拍有幾格
const JD_OPP = [
  { id: 'zb_jd1', n: '房小滿', role: '玄武營・新兵', spd: 0.07, wait: [50, 80], tell: 11, look: { head: 'short', hair: '#2a2420', skin: 1, body: 'tunic', cloth: '#26262e', pants: '#1a1a20', blush: 1 }, pos: [46, 25],
    lines: ['「我才來半年，摔人還不太會。被人摔很會。」', '「教頭說我腳底下虛。我覺得是雪滑。」', '「押多少？別押太多，我會心軟。」'], say: '新兵，晃得慢，出招前壓得很明顯' },
  { id: 'zb_jd2', n: '褚大樁', role: '玄武營・什長', spd: 0.10, wait: [40, 65], tell: 8, look: { head: 'band', hair: '#1e1e22', skin: 2, body: 'tunic', cloth: '#1e1e26', pants: '#1a1a20', build: 'stout', beardStyle: 'stubble', blush: 1 }, pos: [48, 25],
    lines: ['「下盤要穩。腳像樁，人才叫樁。」', '「我輸過一回，在牆頭上，輸給風。」', '「酒錢先擺著，摔完再說。」'], say: '什長，下盤穩，晃得不快但出招急' },
  { id: 'zb_jd3', n: '聶不倒', role: '玄武營・角抵手', spd: 0.14, wait: [30, 50], tell: 6, look: { head: 'short', hair: '#141414', skin: 2, body: 'tunic', cloth: '#14141a', pants: '#141418', build: 'tall', scar: 1, blush: 1 }, pos: [46, 28],
    lines: ['「營裡四年，沒躺過沙。」', '「看我的肩，別看我的臉。」', '「贏了我，教頭會記你一筆。」'], say: '營裡第一，晃得快、出招前只壓一下' }
];
const JD_MOVE = { push: '推', trip: '絆', pull: '拉' }, JD_KEY = { ArrowLeft: 'push', Digit1: 'push', ArrowDown: 'trip', Digit2: 'trip', ArrowRight: 'pull', Digit3: 'pull' };
const jdTired = () => P.fat >= BJD.tired;
// 條子落在哪一格：後仰（左）推、站正（中）絆、前傾（右）拉；格與格之間是空檔
function jdZone(st, b) { const a = st.tired ? 0.55 : 0.45, m = st.tired ? 0.15 : 0.25; return b < -a ? 'push' : b > a ? 'pull' : Math.abs(b) < m ? 'trip' : null; }
const JD_TELL = { push: -0.85, trip: 0, pull: 0.85 };   // 預備時條子停在哪
function jdNew(oi, rng, tired) {
  const o = JD_OPP[oi]; return { oi, t: 0, ph: rng() * 6.28, b: 0, sc: [0, 0], next: o.wait[0] + Math.floor(rng() * (o.wait[1] - o.wait[0])), tell: 0, tz: null, pause: 10, press: null, plan: null, tired, last: '', lastT: -99, over: 0, flip: 1 };
}
// 一格：條子晃、他預備、出招；act（自動）或 st.press（人按的）給這一格出什麼
function jdStep(st, rng, act) {
  const o = JD_OPP[st.oi], sp = o.spd * (st.tired ? 1.3 : 1) * (1 + 0.45 * Math.sin(st.t * 0.05 + st.oi));
  st.t++;
  if (st.over) return;
  if (st.pause > 0) { st.pause--; st.press = null; if (!st.pause) { st.ph = rng() * 6.28; st.next = o.wait[0] + Math.floor(rng() * (o.wait[1] - o.wait[0])); } return; }
  let landed = false;
  if (st.tell > 0) { st.b += (JD_TELL[st.tz] - st.b) * 0.5; if (--st.tell === 0) landed = true; }
  else { if (rng() < 0.012) st.flip = -st.flip; st.ph += sp * st.flip; st.b = Math.sin(st.ph); if (--st.next <= 0) { st.tz = ['push', 'trip', 'pull'][Math.floor(rng() * 3)]; st.tell = Math.max(3, o.tell - (st.tired ? 3 : 0)); } }
  const m = st.press || (act ? act(st, rng) : null); st.press = null;
  const score = (w, why) => { st.sc[w]++; st.last = why; st.lastW = w; st.lastT = st.t; st.tell = 0; st.pause = BJD.pause; st.plan = null; if (st.sc[w] >= 2) st.over = 1; };
  if (m) { const tl = st.tell > 0 || landed, z = tl ? st.tz : jdZone(st, st.b); if (m === z) score(0, tl ? `借他的力一${JD_MOVE[m]}，他倒在沙上` : `他${{ push: '往後仰', trip: '站得太正', pull: '往前傾' }[m]}，你一${JD_MOVE[m]}，他倒在沙上`); else score(1, `你${JD_MOVE[m]}空了，被他反手摔倒`); }
  else if (landed) score(1, `他${{ push: '往前一撲', trip: '一腳掃來', pull: '抓住你一拽' }[st.tz]}，你沒接住`);
}
// 不用真的按：smart 看到條子進格再按（反應 150–350 毫秒）、mash 亂按、idle 不按
const JD_AUTO = {
  smart(st, rng) {
    if (st.plan) { if (--st.plan.d <= 0) { const m = st.plan.m; st.plan = null; return m; } return null; }
    const z = st.tell > 0 ? st.tz : jdZone(st, st.b); if (z && (st.tell > 0 || rng() < 0.2)) st.plan = { m: z, d: 3 + Math.floor(rng() * 5) }; return null;
  },
  mash: (st, rng) => (rng() < 0.08 ? ['push', 'trip', 'pull'][Math.floor(rng() * 3)] : null),
  idle: () => null
};
function jdSim(oi, pol, rng, tired) { const st = jdNew(oi, rng, tired); while (!st.over && st.t < 5000) jdStep(st, rng, JD_AUTO[pol]); return st; }

boxiGame('jiaodi', { n: '角抵', luck: 0, mins: BJD.mins, bet: BJD.bet, rule: [] });
const JD_AT = [50, 28];
boxiSite('zb_jiaodi', {
  n: '玄武營校場', map: 'zhenbei', at: [JD_AT], games: ['jiaodi'], hours: [15, 18], bet: BJD.bet, cap: 40, big: 0,
  put: [[JD_AT[0], JD_AT[1], O.BEI_JAR]],
  npc: { id: 'zb_jdcoach', n: '甘守拙', role: '玄武營・校場教頭', job: 'soldier', look: { head: 'helmet', hair: '#5a5a5e', skin: 1, body: 'armor', cloth: '#1e1e26', pants: '#1a1a20', beardStyle: 'full', wrinkle: 1, blush: 1 },
    pos: [49, 27], fx: -1, lines: ['「收操前後摔一摔，筋骨才不凍住。」', '「押的是酒錢，輸了請酒，不許賴。」', '「看他的肩，肩一沉就是要出手了。」', '「累了就別上，累的人腳底是空的。」'] }
});
for (const o of JD_OPP) beiNpc(o.id, o.n, o.role, 'soldier', o.look, o.pos, o.lines);
// 校場的沙圈：踩實的黃土（只換地面，東西照舊）
{ const b0 = MAPS.zhenbei.build; MAPS.zhenbei.build = function () { const r = b0.apply(this, arguments); for (let y = 24; y <= 28; y++) for (let x = 44; x <= 50; x++) if (((x - 47.5) / 3.2) ** 2 + ((y - 26.2) / 2.4) ** 2 <= 1 && ZN[K(x, y)] < 0 && GR[K(x, y)] === G.ZB_YARD) GR[K(x, y)] = G.LOESS; return r; }; }
// 沙圈的畫：鎮北城的地是自己畫的（art_zhenbei.js），黃土不在它那幾種裡；這裡補畫沙與一圈草繩
{ const g0 = MAPS.zhenbei.ground; MAPS.zhenbei.ground = function (g) {
  g0(g); const sand = ['#a98d5c', '#b69a66', '#c6ab78', '#d4bc8c'];
  for (let y = 24; y <= 28; y++) for (let x = 44; x <= 50; x++) { if (GR[K(x, y)] !== G.LOESS) continue;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const px = x * 16 + i, py = y * 16 + j, n = h2(px >> 1, py >> 1, 9281); R(g, sand[n < .3 ? 0 : n < .6 ? 1 : n < .9 ? 2 : 3], px, py, 1, 1); } }
  for (let a = 0; a < 200; a++) { const t = a / 200 * 6.283; R(g, a % 4 < 2 ? '#7a5434' : '#c8a058', Math.round((47.5 + 3.2 * Math.cos(t)) * 16), Math.round((26.7 + 2.4 * Math.sin(t)) * 16), 2, 2); }
}; }
// 角抵的時辰，沒腰牌的人門衛也放進內城（只到校場）
{ const B0 = zbBlockWhy; zbBlockWhy = function (x, y) {
  const w = B0(x, y); if (!w || w[0] !== '內城門衛' || !bxOpenAt(BX.S.zb_jiaodi)) return w;
  const s = beiS(); if (s.gate !== day()) { s.gate = day(); log('內城門衛：「來角抵的？進去吧，只准在校場，收操就出來。」', 'sys'); }
  return null;
}; }
// 連贏三個的稱呼：鎮北城的人招呼時叫你角抵手
{ const G0 = greetLine; greetLine = function (e) { const g = G0(e); return e && e.k === 'npc' && mapId() === 'zhenbei' && S.boxi && S.boxi.bei && S.boxi.bei.jd.title ? '角抵手，' + g : g; }; }

const BJDA = { mode: 'card', oi: 0, bet: 2, st: null, rng: null, last: 0, msg: '', done: true };
function jdWhy(bet) { const w = boxiWhy('zb_jiaodi', 'jiaodi', bet); return w; }
// 下場：扣酒錢、走 20 分鐘、疲累 +5；塞了結果或自動就直接算完
function jdStart(oi, bet) {
  const w = jdWhy(bet); if (w) { log(w, 'bad'); return false; }
  if (!(bet >= BJD.bet[0] && bet <= BJD.bet[1])) return false;
  const tired = jdTired(), fix = bxFix(); P.gold = bxR2(P.gold - bet); passTime(BJD.mins, { safe: 1 }); P.fat = clamp(P.fat + BJD.fat, 0, 100);   // 塞的結果先拿：走時間時別的場子（放鴉賽、賽馬）會結算
  const rng = rcRng(rcSeed(S.t, 41) + oi); Object.assign(BJDA, { mode: 'fight', oi, bet, rng, st: jdNew(oi, rng, tired), last: performance.now(), msg: '', done: false });
  const auto = beiAuto();
  if (fix) { BJDA.st.sc = fix === 'win' ? [2, 0] : [0, 2]; BJDA.st.over = 1; BJDA.st.last = fix === 'win' ? '他往後仰，你一推，他倒在沙上' : '他往前一撲，你沒接住'; BJDA.st.lastW = fix === 'win' ? 0 : 1; }
  else if (auto) { while (!BJDA.st.over && BJDA.st.t < 5000) jdStep(BJDA.st, rng, JD_AUTO[auto]); }
  if (BJDA.st.over) jdEnd();
  UI.refresh(); return true;
}
function jdEnd() {
  const st = BJDA.st, o = JD_OPP[st.oi], win = st.sc[0] >= 2, ret = win ? BJDA.bet * 2 : 0, J = beiS().jd;
  P.gold = bxR2(P.gold + ret); boxiRec('zb_jiaodi', 'jiaodi', BJDA.bet, ret);
  BJDA.done = true; BJDA.msg = win ? `你 ${st.sc[0]}：${st.sc[1]} 摔贏${o.n}，拿回 ${ret} 兩酒錢。` : `${o.n} ${st.sc[1]}：${st.sc[0]} 摔贏你，輸了 ${BJDA.bet} 兩酒錢。`;
  log(`角抵：${BJDA.msg}`, win ? 'good' : 'bad');
  if (win) { if (!J.beat.includes(o.id)) J.beat.push(o.id); } else J.beat = [];
  if (win && J.beat.length >= 3 && !J.done) {
    J.done = 1; J.title = 1; facRep('xuanwu', 1, '在校場連摔三個');
    log('教頭甘守拙在冊子上記了一筆：「連摔三個，從今天起營裡叫你角抵手。」', 'good');
  }
  save();
}
function jdPanel() {
  Object.assign(BJDA, { mode: 'card', msg: '', done: true, st: null });
  casOpenPanel({
    cas: 1, boxi: { s: 'zb_jiaodi', g: 'jiaodi' }, draw: jdDraw,
    render() {
      const s = BX.S.zb_jiaodi, fight = BJDA.mode === 'fight' && !BJDA.done, w = jdWhy(BJDA.bet), seen = bxS().seen.jiaodi, J = beiS().jd;
      const rule = ['上面那條是他的重心：他後仰時推（← 或 1）、站正時絆（↓ 或 2）、前傾時拉（→ 或 3）；按錯了被他反摔。', '他出招前身子一壓、條子停在一格：那半拍裡按那一格是借力，不按就被摔。三下兩勝，贏了拿回兩倍酒錢。', `一場 ${BJD.mins} 分鐘、疲累 +${BJD.fat}；疲累 ${BJD.tired} 以上條子晃得快、格子窄，吃虧。連贏三個人（中間沒輸）有玄武軍聲望。`];
      const opp = cellsHTML(JD_OPP.map((o, i) => ({ ic: bxTokURL(o.n[0]), n: `${o.n}・${o.role.replace(/^.*・/, '')}`, tip: o.say + (J.beat.includes(o.id) ? '\n（這一輪摔贏過）' : ''), act: 'opp', arg: i, sel: i === BJDA.oi, br: '★'.repeat(i + 1) })), 0);
      const tired = jdTired() ? `你疲累 ${Math.round(P.fat)}：條子會晃得快、格子窄。` : '';
      const note = (BJDA.done && BJDA.msg ? BJDA.msg + ' ' : '') + (w || `${tired}連贏 ${J.beat.length}／3${J.title ? '・你是角抵手' : ''}。`);
      return { title: `${s.n}・角抵 <small>身上 ${bxR2(P.gold)} 兩・今天這裡 ${bxSign(bxSt('zb_jiaodi').net)} 兩・一場 ${BJD.mins} 分鐘${seen ? qHTML(rule.join('\n')) : ''}</small>`, cls: 'cas bxp',
        body: `${cvHTML(880, 300)}${seen ? '' : `<p class="note">${rule.map(esc).join('<br>')}</p>`}`
          + (fight ? `<div class="row">${['push', 'trip', 'pull'].map((m, i) => optHTML({ act: 'mv', arg: m, label: JD_MOVE[m], extra: ['←・1', '↓・2', '→・3'][i] })).join('')}</div>`
            : `<div class="bxrow"><span>挑對手</span>${opp}</div><div class="bxrow"><span>押多少</span>${beiChips(BJD.bet[0], BJD.bet[1], BJDA.bet)}</div>`
              + `<p class="note bxres">${esc(note)}</p><div class="row">${optHTML({ act: 'go', label: `下場・押 ${BJDA.bet} 兩`, extra: 'Enter', cls: 'hot', dis: !!w })}${optHTML({ act: 'leave', label: '離開', extra: 'Esc' })}</div>`) };
    },
    on: {
      opp(i) { if (BJDA.done) { BJDA.oi = +i; BJDA.msg = ''; } }, bet(n) { if (BJDA.done) { BJDA.bet = +n; BJDA.msg = ''; } },
      go() { if (BJDA.done && jdStart(BJDA.oi, BJDA.bet)) renderPanel(); }, mv(m) { if (!BJDA.done && BJDA.st) BJDA.st.press = m; },
      leave() { if (BJDA.done) closePanel(); }
    },
    key(c) {
      if (!BJDA.done) { const m = JD_KEY[c]; if (m) BJDA.st.press = m; return true; }
      if (c === 'Enter' || c === 'Space') { this.on.go(); renderPanel(); return true; }
      if (c === 'ArrowLeft' || c === 'ArrowRight') { BJDA.oi = clamp(BJDA.oi + (c === 'ArrowLeft' ? -1 : 1), 0, 2); renderPanel(); return true; }
      if (c === 'ArrowUp' || c === 'ArrowDown') { const L = [1, 2, 5, 10], i = L.indexOf(BJDA.bet); BJDA.bet = L[clamp(i + (c === 'ArrowUp' ? 1 : -1), 0, 3)]; renderPanel(); return true; }
      return false;
    }
  });
}
function jdDraw(g, W, H, now) {
  const st = BJDA.st, o = JD_OPP[BJDA.oi];
  if (BJDA.mode === 'fight' && st && !BJDA.done) { while (now - BJDA.last >= BJD.tick && !(st.over && st.t - st.lastT >= 12)) { BJDA.last += BJD.tick; jdStep(st, BJDA.rng, null); } if (st.over && st.t - st.lastT >= 12) { jdEnd(); renderPanel(); UI.refresh(); } }
  g.fillStyle = '#2a2e36'; g.fillRect(0, 0, W, H); g.fillStyle = '#c8c8c0'; for (let i = 0; i < 60; i++) g.fillRect((i * 97) % W, 70 + (i * 41) % 40, 3, 2);
  g.fillStyle = OUT; g.beginPath(); g.ellipse(W / 2, 236, 330, 52, 0, 0, 7); g.fill(); g.fillStyle = '#b69a66'; g.beginPath(); g.ellipse(W / 2, 236, 324, 48, 0, 0, 7); g.fill();
  g.fillStyle = '#c6ab78'; g.beginPath(); g.ellipse(W / 2 - 30, 228, 240, 26, 0, 0, 7); g.fill();
  // 重心條：三格（推｜絆｜拉），中間空檔是暗的
  const bx = 160, bw = W - 320, by = 26, bh = 26, fight = BJDA.mode === 'fight' && st, tired = fight ? st.tired : jdTired(), a = tired ? 0.55 : 0.45, m = tired ? 0.15 : 0.25, X = (v) => bx + (v + 1) / 2 * bw;
  g.fillStyle = OUT; g.fillRect(bx - 3, by - 3, bw + 6, bh + 6); g.fillStyle = '#1a1612'; g.fillRect(bx, by, bw, bh);
  for (const [z0, z1, mv, c] of [[-1, -a, 'push', '#3a6a9a'], [-m, m, 'trip', '#8a6a2a'], [a, 1, 'pull', '#8a3a34']]) {
    const lit = fight && st.tell > 0 && st.tz === mv; g.fillStyle = lit ? '#f2c050' : c; g.fillRect(X(z0), by, X(z1) - X(z0), bh);
    ctext(g, JD_MOVE[mv], (X(z0) + X(z1)) / 2, by + bh / 2, { al: 'center', b: 1, sz: 16, c: lit ? '#1a1612' : '#efe6cf' });
  }
  ctext(g, '後仰', bx - 10, by + bh / 2, { al: 'right', sz: 13, c: '#9bb0ab' }); ctext(g, '前傾', bx + bw + 10, by + bh / 2, { sz: 13, c: '#9bb0ab' });
  const b = fight ? st.b : Math.sin(now / 600) * 0.9; g.fillStyle = OUT; g.fillRect(X(b) - 5, by - 8, 10, bh + 16); g.fillStyle = '#fff4c0'; g.fillRect(X(b) - 3, by - 6, 6, bh + 12);
  // 兩個人：你在左、他在右（朝左）；他的身子照條子傾
  const tell = fight && st.tell > 0, justW = fight && st.t - st.lastT < 14 ? st.lastW : -1, over = BJDA.done && BJDA.msg && st;
  const meDown = justW === 1 || (over && st.sc[1] >= 2), himDown = justW === 0 || (over && st.sc[0] >= 2);
  beiWrestler(g, W / 2 - 60, 240, { s: 5, cloth: '#2a4a6a', skin: '#e0b088', hair: '#2a2420', lean: meDown ? 0 : 0.25, down: meDown });
  beiWrestler(g, W / 2 + 60, 240, { s: 5, flip: 1, cloth: o.look.cloth, skin: '#c89868', hair: o.look.hair, lean: himDown ? 0 : -b * 0.6 + 0.2, crouch: tell, down: himDown });
  if (tell && Math.floor(now / 120) % 2) ctext(g, '！', W / 2 + 70, 92, { al: 'center', b: 1, sz: 34, c: '#f2c050' });
  ctext(g, `你　${'●'.repeat(fight ? st.sc[0] : 0)}${'○'.repeat(2 - (fight ? st.sc[0] : 0))}`, 30, 90, { b: 1, sz: 16, c: '#9fd3f0' });
  ctext(g, `${'●'.repeat(fight ? st.sc[1] : 0)}${'○'.repeat(2 - (fight ? st.sc[1] : 0))}　${o.n}`, W - 30, 90, { al: 'right', b: 1, sz: 16, c: '#ee9a8c' });
  if (fight && st.t - st.lastT < 30 && st.last) ctext(g, st.last + '。', W / 2, 120, { al: 'center', b: 1, sz: 17, c: st.lastW === 0 ? '#8fd07f' : '#ee6a5c' });
  else if (tell) ctext(g, '他要出手了！條子停在哪一格就按哪一下', W / 2, 120, { al: 'center', b: 1, sz: 16, c: '#f2c050' });
  else if (!fight || BJDA.done) ctext(g, BJDA.msg || `${o.n}：${o.say}`, W / 2, 120, { al: 'center', b: 1, sz: 15, c: '#f2d27a' });
}
Object.assign(ODEF[O.BEI_JAR], {
  use() { const w = jdWhy(); if (w) return log(w, 'bad'); jdPanel(); },
  hint() { const w = jdWhy(); return { how: '撞上去', act: '下場角抵', t: '押 1–10 兩酒錢', st: w ? w.replace(/[。：].*$/, '') : '可以下場', off: !!w }; }
});

/* ================= 冰上擲石 ================= */
// 冰道：x 0（出手）到 100（底線），圈心在 x 80、半徑 8；兩邊 |y| > 9 出界。每格速度減 f
const BCU = { tick: 30, mins: 30, len: 100, hx: 80, hr: 8, side: 9, r: 1.6, f: 0.035, d0: 30, dr: 85, aim: 6, cycle: 1700, cap: 48, rep: 3 };
const CU_STAKE = [['dh_zun', 2], ['hyn_urchin', 2], ['hyn_fat', 1], ['wood', 4]].filter(([id]) => ITEMS[id]);
const cuVal = (i) => ITEMS[CU_STAKE[i][0]].v * CU_STAKE[i][1];
const cuStakeTxt = (i) => `${ITEMS[CU_STAKE[i][0]].n} ×${CU_STAKE[i][1]}`;
const cuP = (d) => (d - BCU.d0) / BCU.dr;   // 滑這麼遠要多大的力
const cuMeter = (ms) => { const u = (ms / BCU.cycle) % 1; return u < 0.5 ? u * 2 : 2 - u * 2; };   // 按住的力道：0→1→0 來回
function cuThrow(st, p, ay, mine, rng) {
  const d = (BCU.d0 + clamp(p, 0, 1) * BCU.dr) * (1 + (rng() - 0.5) * 0.05), v = -BCU.f / 2 + Math.sqrt(BCU.f * BCU.f / 4 + 2 * BCU.f * d), a = Math.atan2(ay + (rng() - 0.5) * 0.8, BCU.hx);
  st.stones.push({ x: 0, y: 0, vx: v * Math.cos(a), vy: v * Math.sin(a), mine, out: 0 }); st.moving = 1;
}
function cuStep(st) {
  let mv = 0;
  for (const s of st.stones) { if (s.out) continue; const sp = Math.hypot(s.vx, s.vy); if (sp <= BCU.f) { s.vx = s.vy = 0; continue; } mv = 1; const k = (sp - BCU.f) / sp; s.x += s.vx; s.y += s.vy; s.vx *= k; s.vy *= k;
    if (s.x > BCU.len + BCU.r || Math.abs(s.y) > BCU.side) s.out = 1; }
  const L = st.stones.filter(s => !s.out);
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const A = L[i], B = L[j], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy); if (d >= BCU.r * 2 || d === 0) continue;
    const nx = dx / d, ny = dy / d, va = A.vx * nx + A.vy * ny, vb = B.vx * nx + B.vy * ny; if (va - vb <= 0) continue;
    A.vx += (vb - va) * nx; A.vy += (vb - va) * ny; B.vx += (va - vb) * nx; B.vy += (va - vb) * ny; const o = (BCU.r * 2 - d) / 2; A.x -= nx * o; A.y -= ny * o; B.x += nx * o; B.y += ny * o; st.hit = st.t; mv = 1;
  }
  st.t = (st.t || 0) + 1; st.moving = mv;
}
const cuDist = (s) => Math.hypot(s.x - BCU.hx, s.y);
// 誰贏：圈裡離圈心最近的那顆（'me'／'him'／'tie'）
function cuWho(st) { const L = st.stones.filter(s => !s.out && cuDist(s) <= BCU.hr + BCU.r).sort((a, b) => cuDist(a) - cuDist(b)); return !L.length ? 'tie' : L[0].mine ? 'me' : 'him'; }
// 怎麼擲：對方的石頭最近就打掉它（打的機率 hit），不然往圈心推；sdP、sdA 是手不穩
function cuPlan(st, mine, rng, sdP, sdA, hit) {
  const L = st.stones.filter(s => !s.out && cuDist(s) <= BCU.hr + BCU.r).sort((a, b) => cuDist(a) - cuDist(b));
  let D = BCU.hx, ay = 0; if (L.length && L[0].mine !== mine && rng() < hit) { D = L[0].x + 14; ay = L[0].y * BCU.hx / Math.max(20, L[0].x); }
  return [cuP(D) + beiGauss(rng) * sdP, ay + beiGauss(rng) * sdA];
}
const CU_HIM = [0.05, 0.9, 0.45];
const CU_AUTO = { smart: (st, rng) => cuPlan(st, 1, rng, 0.03, 0.5, 0.7), mash: (st, rng) => [rng(), (rng() - 0.5) * 10], idle: () => [0, 0] };
function cuSim(pol, rng) {   // 一局整個跑完（測試與自動用）
  const st = { stones: [], t: 0 };
  for (let k = 0; k < 6; k++) { const me = k % 2 === 1, [p, ay] = me ? CU_AUTO[pol](st, rng) : cuPlan(st, 0, rng, ...CU_HIM); cuThrow(st, p, ay, me ? 1 : 0, rng); let n = 0; while (st.moving && n++ < 2000) cuStep(st); }
  return cuWho(st);
}
const BCUA = { mode: 'card', si: 0, st: null, rng: null, k: 0, ph: '', aim: 0, t0: 0, last: 0, wait: 0, msg: '', done: true, who: '' };
const cuWhy = (si) => { const w = boxiWhy('hy_bingshi', 'bingshi'); if (w || si === undefined) return w; const [id, n] = CU_STAKE[si]; return countItem(id) < n ? `身上${ITEMS[id].n}不夠（${countItem(id)}／${n}）。` : ''; };
function cuStart(si) {
  const w = cuWhy(si); if (w) { log(w, 'bad'); return false; }
  const [id, n] = CU_STAKE[si], fix = bxFix(); takeItems(id, n); passTime(BCU.mins, { safe: 1 });
  const rng = rcRng(rcSeed(S.t, 43)); Object.assign(BCUA, { mode: 'play', si, rng, st: { stones: [], t: 0 }, k: 0, ph: 'him', aim: 0, last: performance.now(), wait: performance.now() + 700, msg: '', done: false, who: '' });
  const auto = beiAuto();
  if (fix) cuEnd(fix === 'win' ? 'me' : fix === 'lose' ? 'him' : 'tie');
  else if (auto) { for (; BCUA.k < 6; BCUA.k++) { const me = BCUA.k % 2 === 1, [p, ay] = me ? CU_AUTO[auto](BCUA.st, rng) : cuPlan(BCUA.st, 0, rng, ...CU_HIM); cuThrow(BCUA.st, p, ay, me ? 1 : 0, rng); let m = 0; while (BCUA.st.moving && m++ < 2000) cuStep(BCUA.st); } cuEnd(cuWho(BCUA.st)); }
  UI.refresh(); return true;
}
function cuEnd(who) {
  const [id, n] = CU_STAKE[BCUA.si], v = cuVal(BCUA.si), back = who === 'me' ? 2 : who === 'tie' ? 1 : 0, C = beiS().cu;
  if (back) addItem(id, n * back);
  boxiRec('hy_bingshi', 'bingshi', v, v * back);
  BCUA.done = true; BCUA.who = who; BCUA.ph = 'done';
  BCUA.msg = who === 'me' ? `你的石頭離圈心最近，贏了：拿回${ITEMS[id].n} ×${n * 2}。` : who === 'him' ? `冰部的石頭最近，輸了${cuStakeTxt(BCUA.si)}。` : '圈裡沒有石頭，算和：東西拿回來。';
  log(`冰上擲石：${BCUA.msg}`, who === 'me' ? 'good' : who === 'him' ? 'bad' : '');
  if (who === 'me' && C.rep < BCU.rep) { C.rep++; facRep('beihai', 1, '冰道上擲石贏了冰部的人'); }
  save();
}
// 一格一格推；人擲完、石頭停了換下一顆
function cuTick(now) {
  const A = BCUA, st = A.st; if (A.done || !st) return;
  while (now - A.last >= BCU.tick) {
    A.last += BCU.tick;
    if (A.ph === 'slide') { cuStep(st); if (!st.moving) { A.k++; if (A.k >= 6) { cuEnd(cuWho(st)); renderPanel(); UI.refresh(); return; } A.ph = A.k % 2 ? 'aim' : 'him'; A.wait = now + 700; renderPanel(); } }
  }
  if (A.ph === 'him' && now >= A.wait) { const [p, ay] = cuPlan(st, 0, A.rng, ...CU_HIM); cuThrow(st, p, ay, 0, A.rng); A.ph = 'slide'; A.last = now; renderPanel(); }
}
function cuRelease(now) { const A = BCUA; if (A.ph !== 'charge') return; cuThrow(A.st, cuMeter(now - A.t0), A.aim, 1, A.rng); A.ph = 'slide'; A.last = now; renderPanel(); }
function cuCharge(now) { if (BCUA.ph === 'aim' && !BCUA.done) { BCUA.ph = 'charge'; BCUA.t0 = now; } }
addEventListener('keyup', (ev) => { if (PANEL && PANEL.draw === cuDraw && ev.code === 'Space') cuRelease(performance.now()); });
addEventListener('pointerup', () => { if (PANEL && PANEL.draw === cuDraw) cuRelease(performance.now()); });
addEventListener('pointerdown', (ev) => { if (PANEL && PANEL.draw === cuDraw && ev.target && ev.target.classList && ev.target.classList.contains('casv')) cuCharge(performance.now()); });
function cuPanel() {
  Object.assign(BCUA, { mode: 'card', msg: '', done: true, st: null }); BCUA.si = Math.max(0, CU_STAKE.findIndex(([id, n]) => countItem(id) >= n));
  casOpenPanel({
    cas: 1, boxi: { s: 'hy_bingshi', g: 'bingshi' }, draw: cuDraw,
    render() {
      const play = BCUA.mode === 'play' && !BCUA.done, w = cuWhy(BCUA.si), seen = bxS().seen.bingshi;
      const rule = ['各擲三顆，冰部先、你後手。← → 修方向，按住空白鍵（或在冰上按住滑鼠）蓄力，放開就擲；力道條上亮的那段剛好停在圈裡。', '石頭會撞開別的石頭。擲完六顆，圈裡離正中最近的是誰的誰贏；圈裡沒有石頭算和。', `冰部不收銀兩：押一份東西，贏了拿回兩份，和了拿回原樣。一局 ${BCU.mins} 分鐘。`];
      const stakes = cellsHTML(CU_STAKE.map(([id, n], i) => ({ ic: itemIconURL(id), n: `押${ITEMS[id].n} ×${n}`, tip: `身上 ${countItem(id)}・贏了拿回 ×${n * 2}`, act: 'stake', arg: i, sel: i === BCUA.si, br: n, dim: countItem(id) < n })), 0);
      const note = (BCUA.done && BCUA.msg ? BCUA.msg + ' ' : '') + (w || `押${cuStakeTxt(BCUA.si)}。`);
      return { title: `冰部的冰道・冰上擲石 <small>今天這裡 ${bxSign(bxSt('hy_bingshi').net)} 兩（照東西的價錢算）・一局 ${BCU.mins} 分鐘${seen ? qHTML(rule.join('\n')) : ''}</small>`, cls: 'cas bxp',
        body: `${cvHTML(880, 300)}${seen ? '' : `<p class="note">${rule.map(esc).join('<br>')}</p>`}`
          + (play ? `<p class="note bxres">${BCUA.ph === 'aim' || BCUA.ph === 'charge' ? `第 ${(BCUA.k + 1) / 2} 顆：← → 修方向，按住空白鍵蓄力、放開就擲。` : BCUA.ph === 'him' ? '冰部的人在瞄……' : '石頭在冰上滑……'}</p><div class="row">${optHTML({ act: 'al', label: '往左', extra: '←' })}${optHTML({ act: 'ar', label: '往右', extra: '→' })}</div>`
            : `<div class="bxrow"><span>押什麼</span>${stakes}</div><p class="note bxres">${esc(note)}</p><div class="row">${optHTML({ act: 'go', label: `擲一局・押${cuStakeTxt(BCUA.si)}`, extra: 'Enter', cls: 'hot', dis: !!w })}${optHTML({ act: 'leave', label: '離開', extra: 'Esc' })}</div>`) };
    },
    on: {
      stake(i) { if (BCUA.done) { BCUA.si = +i; BCUA.msg = ''; } }, go() { if (BCUA.done && cuStart(BCUA.si)) renderPanel(); },
      al() { if (BCUA.ph === 'aim') BCUA.aim = Math.max(-BCU.aim, BCUA.aim - 0.5); }, ar() { if (BCUA.ph === 'aim') BCUA.aim = Math.min(BCU.aim, BCUA.aim + 0.5); },
      leave() { if (BCUA.done) closePanel(); }
    },
    key(c) {
      if (!BCUA.done) {
        if (c === 'ArrowLeft') this.on.al(); else if (c === 'ArrowRight') this.on.ar(); else if (c === 'Space') cuCharge(performance.now());
        return true;
      }
      if (c === 'Enter') { this.on.go(); renderPanel(); return true; }
      if (c === 'ArrowLeft' || c === 'ArrowRight') { BCUA.si = (BCUA.si + (c === 'ArrowLeft' ? CU_STAKE.length - 1 : 1)) % CU_STAKE.length; renderPanel(); return true; }
      return false;
    }
  });
}
function cuDraw(g, W, H, now) {
  cuTick(now);
  const A = BCUA, st = A.st, X0 = 70, sc = (W - 110) / BCU.len, CY = 170, X = (x) => X0 + x * sc, Y = (y) => CY + y * sc;
  g.fillStyle = '#dfe6ec'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#a9d2e0'; g.fillRect(X(-4), Y(-BCU.side), X(BCU.len) - X(-4), BCU.side * 2 * sc); g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 40; i++) g.fillRect(X((i * 37) % BCU.len), Y(((i * 13) % 17) - 8.5), 18, 1);
  g.fillStyle = OUT; g.fillRect(X(BCU.len), Y(-BCU.side), 3, BCU.side * 2 * sc);
  for (const [r, c] of [[BCU.hr, '#2a5a9a'], [BCU.hr * 0.66, '#eef4f8'], [BCU.hr * 0.33, '#c8302a']]) { g.fillStyle = c; g.beginPath(); g.arc(X(BCU.hx), CY, r * sc, 0, 7); g.fill(); }
  g.fillStyle = '#eef4f8'; g.beginPath(); g.arc(X(BCU.hx), CY, 3, 0, 7); g.fill();
  const aiming = !A.done && st && (A.ph === 'aim' || A.ph === 'charge');
  if (aiming) { g.strokeStyle = 'rgba(42,90,154,.7)'; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(X(0), CY); g.lineTo(X(BCU.hx), Y(A.aim)); g.stroke(); g.setLineDash([]); }
  // 石頭
  if (st) for (const s of st.stones) if (!s.out) beiStone(g, X(s.x), Y(s.y), BCU.r * sc, s.mine);
  const left = st ? [3 - st.stones.filter(s => s.mine).length, 3 - st.stones.filter(s => !s.mine).length] : [3, 3];
  for (let i = 0; i < left[0]; i++) beiStone(g, 30 + i * 30, 40, 10, 1); for (let i = 0; i < left[1]; i++) beiStone(g, W - 40 - i * 30, 40, 10, 0);
  ctext(g, '你（藍）', 30, 66, { sz: 13, b: 1, c: '#2a4a8a', sh: false }); ctext(g, '冰部（紅）', W - 40, 66, { al: 'right', sz: 13, b: 1, c: '#8a2a24', sh: false });
  // 力道條（左邊直的）：亮的那段剛好停在圈裡
  const mx = 20, my = 90, mh = 150, lo = cuP(BCU.hx - BCU.hr), hi = cuP(BCU.hx + BCU.hr);
  g.fillStyle = OUT; g.fillRect(mx - 3, my - 3, 22, mh + 6); g.fillStyle = '#2a3440'; g.fillRect(mx, my, 16, mh); g.fillStyle = '#6aa86a'; g.fillRect(mx, my + mh * (1 - hi), 16, mh * (hi - lo));
  const pw = A.ph === 'charge' ? cuMeter(now - A.t0) : 0, inB = pw >= lo && pw <= hi; g.fillStyle = inB ? '#8fe08f' : '#f2c050'; g.fillRect(mx, my + mh * (1 - pw), 16, mh * pw);
  g.fillStyle = 'rgba(106,168,106,.45)'; g.fillRect(mx, my + mh * (1 - hi), 16, mh * (hi - lo)); g.fillStyle = '#eef4f8'; for (const v of [lo, hi]) g.fillRect(mx - 5, my + mh * (1 - v) - 1, 26, 2);   // 停在圈裡的那段：蓄力時也看得到
  g.fillStyle = OUT; g.fillRect(mx - 4, my + mh * (1 - pw) - 2, 24, 3);
  if (aiming) beiStone(g, X(0), CY, BCU.r * sc, 1);   // 手上那顆
  if (A.done && st) { const L = st.stones.filter(s => !s.out && cuDist(s) <= BCU.hr + BCU.r).sort((a, b) => cuDist(a) - cuDist(b)); if (L[0]) { g.strokeStyle = '#f2c050'; g.lineWidth = 3; g.beginPath(); g.arc(X(L[0].x), Y(L[0].y), BCU.r * sc + 5, 0, 7); g.stroke(); } }
  ctext(g, '力道', mx + 8, my + mh + 16, { al: 'center', sz: 12, b: 1, c: '#2a3440', sh: false });
  if (A.done && A.msg) { g.fillStyle = 'rgba(10,6,4,.8)'; g.fillRect(W / 2 - 300, 16, 600, 40); ctext(g, A.msg, W / 2, 36, { al: 'center', b: 1, sz: 15, c: '#f2d27a' }); }
  else if (aiming) ctext(g, A.ph === 'charge' ? '放開就擲' : '← → 修方向・按住空白鍵蓄力', W / 2, 36, { al: 'center', b: 1, sz: 16, c: '#1a2a3a', sh: false });
  else if (!st) ctext(g, '挑好押什麼，按 Enter 開一局', W / 2, 36, { al: 'center', b: 1, sz: 16, c: '#1a2a3a', sh: false });
  if (st && st.hit !== undefined && st.t - st.hit < 12) ctext(g, '喀！', W / 2, 270, { al: 'center', b: 1, sz: 20, c: '#8a2a24', sh: false });
}
boxiGame('bingshi', { n: '冰上擲石', luck: 0, mins: BCU.mins, bet: [1, 99], rule: [] });
const CU_AT = [20, 43];
boxiSite('hy_bingshi', {
  n: '冰部的冰道', map: 'hanyuan', at: [CU_AT], games: ['bingshi'], hours: [9, 17], cap: BCU.cap, big: 0,
  why: () => (/blizzard/.test(SHL_TIME.weatherHere(S.t)) ? '大雪，冰道看不清，今天不擲。' : ''),
  put: [[CU_AT[0], CU_AT[1], O.BEI_STONES], [35, 43, O.BEI_HOUSE]],
  npc: { id: 'hyn_cuman', n: '凌鐵', role: '北海冰部・擲石手', job: 'hunter', look: { head: 'furcap', hat: '#d8d4c8', hair: '#1a1a1e', skin: 2, body: 'furcoat', cloth: '#5a5a52', trim: '#eef2f4', pants: '#3a3830', earring: 1, paint: '#eef2f4', blush: 1 },
    pos: [21, 42], fx: 1, lines: ['「石頭。不要銀子。拿東西來。」', '「手重了，石頭就跑。」', '「後手好。最後一顆，你擲。」', '「冰上的事，冰說了算。」'] }
});
// 冰道：一條淺青的冰（只換地面）
{ const b0 = MAPS.hanyuan.build; MAPS.hanyuan.build = function () { const r = b0.apply(this, arguments); for (let y = 42; y <= 44; y++) for (let x = 21; x <= 37; x++) if (!OB[K(x, y)] && ZN[K(x, y)] < 0 && !ROAD[K(x, y)]) GR[K(x, y)] = G.HYN_RIM; return r; }; }
Object.assign(ODEF[O.BEI_STONES], {
  use() { const w = cuWhy(); if (w) return log(w, 'bad'); cuPanel(); },
  hint() { const w = cuWhy(); return { how: '撞上去', act: '冰上擲石', t: '押東西，不收銀兩', st: w ? w.replace(/[。：].*$/, '') : '可以擲', off: !!w }; }
});
ODEF[O.BEI_HOUSE].hint = () => null;

/* ================= 放鴉賽 ================= */
const BCR = { at: 17, watch: 300, cut: 0.87 };   // 贏的部分抽一成三（鴉的名單比馬短，同一條公式抽一成五會掉到 85% 以下）
// 十二隻鴉：快 spd、耐 sta、性子 tmp、逆風 wind（1 風大拿手、−1 怕風）
const CR_B = [['老墨', 7, 7, 3, 1], ['鐵嘴', 8, 5, 6, 0], ['小霜', 6, 6, 2, -1], ['黑旋', 9, 3, 8, -1], ['烏金', 6, 8, 3, 1], ['斷羽', 4, 9, 1, 1],
  ['雲裡', 7, 6, 5, 0], ['掠影', 8, 4, 7, 0], ['啞巴', 5, 7, 2, 0], ['飛石', 7, 5, 4, -1], ['雪眉', 5, 8, 2, 1], ['小嘎', 6, 6, 9, 0]].map(([n, spd, sta, tmp, mud], i) => ({ i, n, spd, sta, tmp, mud }));
const CR_BAND = ['#c8302a', '#e8e4d0', '#2a5a9a', '#e8c040', '#3a8a4a', '#8a4ab8'], CR_BANDN = ['紅', '白', '藍', '黃', '綠', '紫'];
const crDay = (t) => Math.floor((t === undefined ? S.t : t) / 1440);
const crStart = (d) => d * 1440 + BCR.at * 60;
function crSay(h) {
  if (h.tmp >= 8) return '這隻看心情，心情好飛第一，不好飛去吃果子。';
  if (h.spd >= 8 && h.sta <= 4) return '出籠快，繞到東峰就喘。';
  if (h.sta >= 8) return '慢，可是不歇。';
  if (h.spd >= 7) return '翅膀硬，今天看著精神。';
  return h.tmp <= 2 ? '穩。不會飛丟。' : '說不準。鴉的事，誰說得準。';
}
const crWindTxt = (h) => (h.mud > 0 ? '風大拿手' : h.mud < 0 ? '怕風' : '風大普通');
const crWindy = (d) => !!sw3Gale(crStart(d));
function crField(d) { const r = rcRng(rcSeed(d, 11)), L = CR_B.map(h => h.i); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L.slice(0, 6); }
const CRO = new Map();
function crOdds(d) {
  const key = d + (crWindy(d) ? 'w' : ''); if (CRO.has(key)) return CRO.get(key);
  const H = crField(d).map(i => CR_B[i]), wind = crWindy(d), r = rcRng(rcSeed(d, 12)), w = H.map(() => 0), pl = H.map(() => 0);
  for (let n = 0; n < RC_MC; n++) { const o = rcRun(H, wind, r).order; w[o[0]]++; pl[o[0]]++; pl[o[1]]++; }
  const f = (c) => Math.min(80, Math.round((1 + (RC_MC / Math.max(1, c) - 1) * BCR.cut) * 10) / 10);
  const o = { win: w.map(f), place: pl.map(c => Math.max(1.1, f(c))) }; CRO.set(key, o); if (CRO.size > 20) CRO.delete(CRO.keys().next().value); return o;
}
const CRT = new Map();
function crResult(d) {
  if (CRT.has(d)) return CRT.get(d);
  const H = crField(d).map(i => CR_B[i]), st = rcRun(H, crWindy(d), rcRng(rcSeed(d, 13))), F0 = window.BOXI_FIX, fix = F0 && Array.isArray(F0[0]) && F0[0].length === 6 ? bxFix() : null;   // 只拿名次表，別的玩法塞的不動
  if (fix) { const tr = st.tr.map(row => row.slice()), fin = st.fin.slice(); fix.forEach((hi, place) => { const from = st.order[place]; st.tr.forEach((row, t) => { row[hi] = tr[t][from]; }); st.fin[hi] = fin[from]; }); st.order = fix.slice(); }
  CRT.set(d, st); if (CRT.size > 8) CRT.delete(CRT.keys().next().value); return st;
}
const BCRA = { mode: 'card', d: -1, t0: 0, sel: 0, type: 'win', bet: 5, msg: '', done: true, hold: -1, held: [], pay: 0 };
const crLog = (s, d) => { if (BCRA.hold === d) BCRA.held.push(s); else log(s, 'sys'); };
function crFlush() { if (BCRA.pay) { P.gold = bxR2(P.gold + BCRA.pay); BCRA.pay = 0; UI.refresh(); } if (BCRA.hold < 0) return; const L = BCRA.held; BCRA.hold = -1; BCRA.held = []; for (const s of L) log(s, 'sys'); }
function crResolve(d, quiet) {
  const R = beiS().crow, mine = R.bets.filter(b => b.d === d); R.bets = R.bets.filter(b => b.d !== d);
  const F = crField(d), o = crResult(d).order;
  o.forEach((hi, place) => { const f = R.form[F[hi]] || (R.form[F[hi]] = []); f.push(place + 1); if (f.length > 5) f.shift(); });
  for (const b of mine) {
    const hit = b.t === 'win' ? o[0] === b.h : o[0] === b.h || o[1] === b.h, ret = hit ? bxR2(b.bet * b.o) : 0;
    P.gold = bxR2(P.gold + ret);
    if (!quiet) crLog(`放鴉賽：先回來的是${CR_B[F[o[0]]].n}。你押${CR_B[F[b.h]].n}${b.t === 'win' ? '獨贏' : '位置'}，${hit ? `中了，領 ${ret} 兩` : '沒中'}。`, d);
    boxiRec('sw_crow', 'crow', b.bet, ret, (t) => crLog(t, d));
  }
}
// 每一步：過了 17 點的那幾天照順序結算；很久沒來只補最近五天的名次
function crSync() {
  if (!S || !S.t) return; const R = beiS().crow, upto = S.t >= crStart(crDay()) ? crDay() : crDay() - 1;
  if (R.last < upto - 5) R.last = upto - 5;
  while (R.last < upto) { const d = ++R.last; crResolve(d, d < upto - 1); }
}
function crBet(j, t, bet) {
  const d = crDay(), w = boxiWhy('sw_crow', 'crow', bet);
  if (w) { log(w, 'bad'); return false; }
  if (S.t >= crStart(d)) { log('今天的鴉飛過了，明天 12 點再來押。', 'bad'); return false; }
  if (!(bet >= 1 && bet <= 30)) return false;
  const o = crOdds(d)[t][j]; P.gold = bxR2(P.gold - bet); beiS().crow.bets.push({ d, h: j, t, bet, o });
  log(`押了${CR_B[crField(d)[j]].n}${t === 'win' ? '獨贏' : '位置'} ${bet} 兩（中了拿回 ${bxR2(bet * o)} 兩）。`); save(); return true;
}
function crWatch() {
  const d = crDay(), wait = crStart(d) - S.t; if (wait < 0 || wait > BCR.watch) return false;
  crFlush(); BCRA.hold = d; BCRA.held = []; const g0 = P.gold; crResult(d);   // 先算好（測試塞的名次表在走時間時會被賽馬那邊拿走）
  if (wait > 0) passTime(wait, { safe: 1 }); crSync(); if (S.over) { crFlush(); return false; }
  BCRA.pay = bxR2(P.gold - g0); P.gold = g0;
  const st = crResult(d), F = crField(d);
  Object.assign(BCRA, { mode: 'race', d, t0: performance.now(), done: !casAnimOn(), msg: `今天這一場：${st.order.slice(0, 3).map((j, i) => `${['頭一個', '二', '三'][i]}${CR_B[F[j]].n}`).join('、')}。` });
  if (BCRA.done) crFlush();
  UI.refresh(); return true;
}
const crStatus = () => { const d = crDay(), w = crStart(d) - S.t; return w <= 0 ? '今天的鴉飛過了，明天 12 點再來押。' : `今天 ${BCR.at} 點放鴉，還有${w >= 60 ? ` ${Math.floor(w / 60)} 小時` : ''}${w % 60 ? ` ${w % 60} 分` : ''}${crWindy(d) ? '・峰上風大' : '・峰上風小'}。`; };
function crPanel() {
  crSync(); Object.assign(BCRA, { mode: 'card', msg: '', done: true });
  casOpenPanel({
    cas: 1, boxi: { s: 'sw_crow', g: 'crow' }, draw: crDraw,
    render() {
      const d = crDay(), busy = BCRA.mode === 'race' && !BCRA.done, dd = busy ? BCRA.d : d, F = crField(dd), od = crOdds(dd), R = beiS().crow, h = CR_B[F[BCRA.sel]];
      const w = boxiWhy('sw_crow', 'crow', BCRA.bet), shut = S.t >= crStart(d), wait = crStart(d) - S.t, first = !bxS().seen.crow;
      const form = (i) => (R.form[i] || []).join(' ') || '沒飛過';
      const crows = cellsHTML(F.map((hi, j) => ({ ic: crIconURL(j), n: `${CR_BANDN[j]}帶・${CR_B[hi].n}`, tip: `近五場：${form(hi)}\n${crWindTxt(CR_B[hi])}`, act: 'sel', arg: j, sel: j === BCRA.sel, br: od[BCRA.type][j] })), 0);
      const types = cellsHTML([['win', '獨贏', '押的鴉頭一個回來才中'], ['place', '位置', '押的鴉前兩個回來就中，賠得少']].map(([id, n, tip]) => ({ ic: bxTokURL(n[0]), n, tip, act: 'type', arg: id, sel: BCRA.type === id })), 0);
      const mine = R.bets.filter(b => b.d === d).map(b => `${CR_B[F[b.h]].n}${b.t === 'win' ? '獨贏' : '位置'} ${b.bet} 兩（×${b.o}）`).join('、');
      const info = `${h.n}（${CR_BANDN[BCRA.sel]}帶）・近五場 ${form(h.i)}・${crWindTxt(h)}・老嘎：「${crSay(h)}」`;
      const note = (BCRA.done && BCRA.msg ? BCRA.msg + ' ' : '') + (w || crStatus() + (mine ? ` 你押了：${mine}。` : ''));
      return { title: `三危石屋坪・放鴉賽 <small>身上 ${bxR2(P.gold)} 兩・今天這裡 ${bxSign(bxSt('sw_crow').net)} 兩</small>`, cls: 'cas bxp',
        body: `${cvHTML(880, 300)}${first ? '<p class="note">六隻鴉繞三座針峰一圈飛回來。押獨贏（頭一個回來）或位置（前兩個）；賠率寫在右下角，押 1 兩中了拿回那麼多。<br>看近五場、老嘎的話、今天峰上的風：風大時逆風拿手的鴉佔便宜。每天 17 點一場，押了人不在也照付。<br>純看運氣：贏的部分抽一成多。</p>' : ''}`
          + `<div class="bxrow"><span>押哪隻</span>${crows}</div><p class="note">${esc(info)}</p><div class="bxrow"><span>押法</span>${types}<span style="flex:0 0 12px"></span>${beiChips(1, 30, BCRA.bet)}</div>`
          + `<p class="note bxres">${busy ? '……' : esc(note)}</p><div class="row">`
          + optHTML({ act: 'go', label: `押下去・${BCRA.bet} 兩`, extra: 'Enter', cls: 'hot', dis: busy || !!w || shut })
          + optHTML({ act: 'watch', label: '等著看', extra: shut ? '' : `等${wait >= 60 ? ` ${Math.floor(wait / 60)} 小時` : ''}${wait % 60 ? ` ${wait % 60} 分` : ''}・W`, dis: busy || shut || wait > BCR.watch })
          + optHTML({ act: 'leave', label: '離開', extra: 'Esc', dis: busy }) + '</div>' };
    },
    on: {
      sel(j) { crCard(); BCRA.sel = +j; }, type(t) { crCard(); BCRA.type = t; }, bet(n) { crCard(); BCRA.bet = +n; },
      go() { crCard(); crBet(BCRA.sel, BCRA.type, BCRA.bet); UI.refresh(); }, watch() { crCard(); crWatch(); },
      leave() { if (BCRA.mode === 'card' || BCRA.done) closePanel(); }
    },
    key(c) {
      if (BCRA.mode === 'race' && !BCRA.done) return true;
      if (BCRA.mode === 'race' && (c === 'Enter' || c === 'Space' || c === 'Escape')) { crCard(); renderPanel(); return true; }
      const m = { Enter: 'go', KeyW: 'watch' }[c]; if (m) { const b = panelEl.querySelector(`[data-act="${m}"]`); if (b && !b.disabled) b.click(); return true; }
      if (c === 'ArrowLeft' || c === 'ArrowRight') { BCRA.sel = (BCRA.sel + (c === 'ArrowLeft' ? 5 : 1)) % 6; renderPanel(); return true; }
      return false;
    }
  });
}
function crCard() { if (BCRA.mode !== 'card' && BCRA.done) { BCRA.mode = 'card'; BCRA.msg = ''; } }
const crIconURL = (j) => bxURL('crow' + j, 32, 32, (g) => { beiCrow(g, 14, 16, CR_BAND[j], 0, 2); bxText(g, String(j + 1), 26, 7, 11, CR_BAND[j]); });
const CR_TICK = 140;
function crDraw(g, W, H, now) {
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#6a5a7a'); sky.addColorStop(0.6, '#c87850'); sky.addColorStop(1, '#e8a060'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = '#b8302a'; for (let i = 0; i < 9; i++) { g.globalAlpha = 0.35; g.beginPath(); g.ellipse((i * 131 + now / 60) % (W + 200) - 100, H - 20 + (i % 3) * 6, 140, 26, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
  const cx = W / 2, cy = 150;
  for (const [x, h, w] of [[cx - 120, 150, 38], [cx, 200, 46], [cx + 120, 165, 40]]) { g.fillStyle = OUT; g.beginPath(); g.moveTo(x - w - 3, H - 30); g.lineTo(x, H - 30 - h - 4); g.lineTo(x + w + 3, H - 30); g.fill(); g.fillStyle = '#3a3440'; g.beginPath(); g.moveTo(x - w, H - 30); g.lineTo(x, H - 30 - h); g.lineTo(x + w, H - 30); g.fill(); g.fillStyle = '#5a5262'; g.beginPath(); g.moveTo(x - w * 0.2, H - 30 - h * 0.8); g.lineTo(x, H - 30 - h); g.lineTo(x + w * 0.15, H - 30 - h * 0.85); g.fill(); }
  g.fillStyle = OUT; g.fillRect(cx - 4, H - 70, 8, 50); g.fillRect(cx - 30, H - 72, 60, 5); g.fillStyle = '#7a5434'; g.fillRect(cx - 28, H - 71, 56, 3);   // 鴉架（起點也是終點）
  const d = BCRA.mode === 'race' ? BCRA.d : crDay(), F = crField(d), race = BCRA.mode === 'race', st = race ? crResult(d) : null;
  let tt = 0; if (st) { tt = casAnimOn() ? (now - BCRA.t0) / CR_TICK : 1e9; if (tt >= st.tr.length - 1 + 8 && !BCRA.done) { BCRA.done = true; crFlush(); renderPanel(); } }
  const posAt = (i) => { if (!st) return 0; const a = Math.min(st.tr.length - 1, Math.floor(tt)), b = Math.min(st.tr.length - 1, a + 1), u = Math.min(1, tt - a); return Math.min(RC_D, st.tr[a][i] + (st.tr[b][i] - st.tr[a][i]) * u); };
  F.forEach((hi, i) => {
    const p = posAt(i), u = p / RC_D, k = 1 + (i - 2.5) * 0.05, rx = 330 * k, ry = 100 * k, x = cx - rx * Math.sin(u * 6.283), y = cy + ry * Math.cos(u * 6.283) - (p > 0 && p < RC_D ? 0 : 4 + i * 2);
    const flying = st && p > 0 && p < RC_D, dir = Math.cos(u * 6.283) >= 0 ? -1 : 1;
    g.save(); g.translate(flying ? x : cx - 70 + i * 28, flying ? y : H - 84 - (i % 2) * 6); if (flying && dir < 0) g.scale(-1, 1); beiCrow(g, 0, 0, CR_BAND[i], flying ? Math.floor(now / 90 + i) % 2 : 0, 3); g.restore();
    if (flying) { const bx = x, by = y - 26; g.fillStyle = OUT; g.beginPath(); g.arc(bx, by, 9, 0, 7); g.fill(); g.fillStyle = CR_BAND[i]; g.beginPath(); g.arc(bx, by, 7, 0, 7); g.fill(); ctext(g, String(i + 1), bx, by + 1, { al: 'center', b: 1, sz: 11, c: i === 1 || i === 3 ? '#1a1a22' : '#fff', sh: false }); }
    const pl = st && st.fin[i] <= tt ? rcOrder(st).indexOf(i) + 1 : 0;
    ctext(g, `${CR_BANDN[i]}・${CR_B[hi].n}${pl ? `　第 ${pl}` : ''}`, 20, 22 + i * 20, { sz: 13, b: !!pl, c: pl === 1 ? '#f2d27a' : CR_BAND[i] === '#2a5a9a' || CR_BAND[i] === '#8a4ab8' ? '#c8c8f0' : CR_BAND[i] });
  });
  if (BCRA.done && BCRA.msg) { g.fillStyle = 'rgba(10,6,4,.8)'; g.fillRect(W / 2 - 280, 14, 560, 40); ctext(g, BCRA.msg, W / 2, 34, { al: 'center', b: 1, sz: 15, c: '#f2d27a' }); }
  else if (!race) ctext(g, crStatus(), W - 20, 24, { al: 'right', b: 1, sz: 14, c: '#f2d27a' });
}
boxiGame('crow', { n: '放鴉賽', luck: 1, mins: 0, bet: [1, 30], rule: [] });
const CR_AT = [40, 58];
boxiSite('sw_crow', {
  n: '石屋坪・放鴉賽', map: 'sanwei', at: [CR_AT], games: ['crow'], hours: [12, 18], bet: [1, 30], cap: 200, big: 60,
  put: [[CR_AT[0], CR_AT[1], O.BEI_CROWB], [CR_AT[0] + 1, CR_AT[1], O.WIDE], [43, 58, O.BEI_PERCH]],
  npc: { id: 'sw3_crowman', n: '老嘎', role: '鴉衛・放鴉賽記名次', job: 'hunter', look: { head: 'hood', hair: '#3a3a3a', skin: 1, body: 'robe', cloth: '#1e1e26', trim: '#5a5a6a', pants: '#1a1a20', beardStyle: 'goatee', wrinkle: 1 },
    pos: [41, 59], fx: -1, lines: ['「六隻，繞三座峰，先回架子的贏。」', '「風大的日子，看腳上那道帶，別看名氣。」', '「名次我記，記了不改。鴉衛的規矩。」', '「押了人走也行，錢我替你記著。」'] }
});
Object.assign(ODEF[O.BEI_CROWB], {
  use() { const w = boxiWhy('sw_crow', 'crow'); if (w) return log(w, 'bad'); crPanel(); },
  hint() { const w = boxiWhy('sw_crow', 'crow'); return { how: '撞上去', act: '押放鴉賽', t: '押 1–30 兩', st: w ? w.replace(/[。：].*$/, '') : crStatus().replace(/。$/, ''), off: !!w }; }
});
ODEF[O.BEI_PERCH].hint = () => null;

/* ================= 冰釣比大小（單狐） ================= */
const DB_LEN = () => 6 + Math.floor(rnd() * 12);   // 6–17 寸
boxiGame('diaobi', {
  n: '冰釣比大小', luck: 1, mins: 15, bet: [1, 10], ms: 2600, cv: [880, 260],
  rule: ['你跟老單各在一個冰洞下竿，各釣一尾冰鱒，量長短。', '你的長贏 1 賠 1；一樣長算他贏。', '純看運氣：玩久了他贏一成不到。'],
  play({ bet }) {
    const [a, b] = bxFix() || [DB_LEN(), DB_LEN()], ret = a > b ? bet * 2 : 0;
    return { ret, out: { a, b }, txt: `你的冰鱒 ${a} 寸，老單的 ${b} 寸${a === b ? '，一樣長算他贏' : ''}` };
  },
  draw(g, W, H, now, A) {
    g.fillStyle = '#a9d2e0'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 50; i++) g.fillRect((i * 71) % W, (i * 29) % H, 22, 1);
    const r = A.res, t = r ? now - A.t0 : 99999, done = !r || A.done;
    [[W * 0.3, '你', r && r.out.a], [W * 0.7, '老單', r && r.out.b]].forEach(([x, who, len], i) => {
      g.fillStyle = OUT; g.beginPath(); g.ellipse(x, 190, 64, 22, 0, 0, 7); g.fill(); g.fillStyle = '#0e2a3a'; g.beginPath(); g.ellipse(x, 190, 58, 18, 0, 0, 7); g.fill();
      const up = !r ? 0 : Math.min(1, Math.max(0, (t - 700 - i * 500) / 600));
      g.strokeStyle = '#efe6cf'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 40, 20); g.lineTo(x, 190 - up * 110 + (r && up < 1 ? Math.sin(t / 60) * 3 : 0)); g.stroke();
      if (len && up > 0) beiFish(g, x, 190 - up * 110 + 18, up >= 1 ? len : len * up);
      ctext(g, who + (len && up >= 1 ? `　${len} 寸` : ''), x, 236, { al: 'center', b: 1, sz: 16, c: '#1a2a3a', sh: false });
    });
    if (r && done) ctext(g, r.ret > A.bet ? `+${bxR2(r.ret - A.bet)} 兩` : `−${A.bet} 兩`, W / 2, 40, { al: 'center', b: 1, sz: 22, c: r.ret > A.bet ? '#2a7a3a' : '#a82a24', sh: false });
    else ctext(g, r ? '等魚咬鉤……' : '押好就下竿', W / 2, 40, { al: 'center', b: 1, sz: 18, c: '#1a2a3a', sh: false });
  }
});
const DB_AT = [30, 38];
boxiSite('dh_diaobi', {
  n: '單狐公洞', map: 'danhu', at: [DB_AT], games: ['diaobi'], hours: [8, 17], bet: [1, 10], cap: 60, big: 0,
  put: [[DB_AT[0], DB_AT[1], O.BEI_FISH], [DB_AT[0] + 1, DB_AT[1], O.WIDE]],
  npc: { id: 'dh_dbman', n: '老單', role: '單狐・冰釣的老手', job: 'hunter', look: { head: 'furcap', hat: '#6a5a4a', hair: '#8a8a8a', skin: 2, body: 'furcoat', cloth: '#5a4a3a', trim: '#c8c0b0', pants: '#3a3430', beardStyle: 'full', wrinkle: 1, blush: 1 },
    pos: [32, 39], fx: -1, lines: ['「一人一尾，比長短。押一兩是一兩。」', '「一樣長算我的，這是單狐的老規矩。」', '「魚咬不咬鉤，誰也說不準。」'] }
});
Object.assign(ODEF[O.BEI_FISH], { use: boxiUse, hint: boxiHint });

/* ================= 鎮北客店：骰寶桌（9A 的骰寶） ================= */
// 划拳：9D 做成各地通用後，主線在這裡登記鎮北客店一行（還沒合併，這一項不另做）
boxiSite('zb_inn_sb', {
  n: '鎮北客店', map: 'zhenbei', at: [[42, 45]], games: ['sicbo'], hours: [17, 24], bet: [1, 20], cap: 120, big: 60,
  put: [[42, 45, O.BX_SBT], [43, 45, O.WIDE]],
  npc: { id: 'zb_sbman', n: '搖盅的冷三', role: '鎮北客店・骰寶桌', job: 'trader', look: { head: 'furcap', hat: '#2a2a30', hair: '#1e1e22', skin: 1, body: 'furcoat', cloth: '#3a3a44', trim: '#6a6a72', pants: '#1e1e24', blush: 1 },
    pos: [42, 46], fx: 0, lines: ['「宵禁了外頭走不得，屋裡搖兩把。」', '「大小一賠一，圍骰通殺。」', '「玄武的人下了牆也來。輸了照樣請酒。」'] }
});

/* ---------- 每一步：場子旁邊的人、放鴉賽結算 ---------- */
{ const T0 = boxiTick; boxiTick = function () {
  T0();
  beiCrew('zhenbei', JD_OPP.map(o => o.id), bxOpenAt(BX.S.zb_jiaodi));
  crSync(); if (!(PANEL && PANEL.draw === crDraw)) crFlush();
}; }

/* ---------- 告訴人哪裡有得玩：大地圖記號、鎮民多一句、角色面板的稱呼、說明頁 ---------- */
MAPS.zhenbei.marks.push(['校場角抵', 47, 26]); MAPS.hanyuan.marks.push(['冰道擲石', 28, 43]); MAPS.sanwei.marks.push(['放鴉賽', 40, 58]); MAPS.danhu.marks.push(['冰釣比大小', 30, 38]);
for (const [id, l] of [['zb_gi', '「下午收操前後校場有角抵，去摔的我放你進去。」'], ['zb_innkeep', '「傍晚屋裡開一張骰寶桌，冷三搖盅。」'], ['hyn_barter', '「冰道上擲石。押東西。凌鐵等人。」'],
  ['hyn_host', '「村北那條冰道，冰部的人白天在那裡擲石頭，押東西不押錢。」'], ['sw3_honey', '「黃昏五點放鴉，老嘎在坪上收注。」']]) if (DEF[id]) DEF[id].lines = [].concat(DEF[id].lines || [], l);
{ const R0 = chRepHTML; chRepHTML = function () { const r = R0(); return S.boxi && S.boxi.bei && S.boxi.bei.jd.title ? r + `<span class="rchip"${chTip('<b>角抵手</b>\n在鎮北城玄武營校場連摔三個，營裡這麼叫你。')}><img src="${bxTokURL('角')}" alt=""><span>角抵手</span></span>` : r; }; }
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), pg = p.find(x => x[0] === '博戲'); if (!pg) return p;
  pg[1] += kv([
    ['角抵', '鎮北城玄武營校場，15–18 點（沒腰牌，這時辰門衛也放你進去）。撞酒罈架挑對手：他後仰推、站正絆、前傾拉；他出手前那半拍按對是借力。三下兩勝，押 1–10 兩，贏了拿回兩倍。連贏三個人有玄武軍聲望和「角抵手」的稱呼；疲累 50 以上吃虧'],
    ['冰上擲石', '寒淵蔓聯村北邊的冰道，9–17 點，大雪不擲。各擲三顆、你後手；← → 修方向，按住空白鍵蓄力、放開就擲。離圈心最近的贏。押東西不押銀兩，贏了拿回兩份'],
    ['放鴉賽', '三危石屋坪，12–17 點押，17 點一場。六隻鴉繞三座針峰，看近五場、老嘎的話、峰上的風，押獨贏或位置'],
    ['冰釣比大小', '單狐公洞旁，8–17 點。各釣一尾比長短，長的贏 1 賠 1，一樣長算老單贏'],
    ['鎮北客店', '傍晚到半夜一張骰寶桌']]);
  return p;
}; }
