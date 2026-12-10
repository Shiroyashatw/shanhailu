'use strict';
/* V2-TB 大事件・斷路幫火併（SPEC-V2-CAL 第 2 節表第 5 列）。共用工具 ev2*（evt_flood.js）；圖在 art_evt3.js（物件 1310–1315）。
 * 起因：不定。匪勢（twS().reg.B）≥ 35、斷路幫還有人手（qqCrew）時每天擲 1%＋每個流寇營 1.2%；上一次火併後 60 日內不再起。
 * 階段：放話 2 日 → 火併 3 日 → 立威 1 日（約 6 日）。屠三老了，兩個頭目搶當家：「血手」雷豹（兇，紅旗，岔口西北的營）、「金算盤」魏九（會做生意，黃旗，岔口東北的營）。
 *   火併的三天每天兩邊打一場，輸的那邊少一個人，地上多一具蓋草蓆的；立威那天看誰勢大，贏的在岔口立木牌掛旗。
 * 正路：找灰窯鎮衙的里正或破曉營百夫長「報官剿匪」，帶三個兵（跟著你走、會打）去撞營前的旗攻營；端一處鎮衙出 20 兩、破曉 +3。
 *   南門外有不敢上路的商隊，護送一程（2 小時，路上被攔，打退 15 兩、天星 +2），一天一趟、最多兩趟。
 * 暗路：投靠一邊（頭目頭上），替他攻對面的營、夜裡燒對面的棚（放火：半小時，被看見就打起來）；他贏了你是功臣：分贓 40 兩、以後過岔口不收買路錢。
 *   兩邊都賣兵器（賣價 ×1.5）：已經賣過對面的，每賣一次三成五被發現，那邊翻臉動手。輸的那邊投靠了的，贏的記你一筆（窮奇寨的仇）。
 * 不管：岔口一帶（官道、野徑）路險加倍 15 天（流寇營、劫商隊／鏢車的事多一倍）；新當家是雷豹＝買路錢漲、劫道更多；是魏九＝買路錢一律四兩、黑攤多擺貨。
 * 結局：一網打盡（兩處都端了）、剿一留一、功臣上位、血手當家、算盤當家。
 * 存檔：S.evt.cur.d；S.evt.x.fd = { last 上次火併那天, risk 路險到哪天, boss 新當家 'hu'|'sh'|'', hero 你是誰的功臣 }。 */
const FEUD = {
  ST: [['talk', '放話', 2], ['war', '火併', 3], ['crown', '立威', 1]],
  B: 35, P: 0.01, PC: 0.012, CD: 60, MEN: 3, RISK: 15, PAY: { raid: 20, esc: 15, loot: 40 }, ARMS: 1.5, CAUGHT: 0.35, BURN: 2, HIT: 3, ESC_MAX: 2,
  LEAD: { hu: { n: '雷豹', t: '血手', flag: '紅旗', side: '岔口西北' }, sh: { n: '魏九', t: '金算盤', flag: '黃旗', side: '岔口東北' } }
};
const FEUD_AT = { camp: { hu: [64, 48], sh: [102, 48] }, bar: [[78, 55], [78, 58], [86, 60], [86, 53]], post: [[75, 53], [88, 62]],
  body: [[70, 53], [74, 58], [92, 57], [96, 52], [67, 56], [99, 55]], sign: [86, 55], cv: [87, 47] };
const feudEv = () => ev2Ev('feud');
const feudSt = (e) => FEUD.ST[e.st][0];
const feudX = () => ev2X('fd', { last: -999, risk: 0, boss: '', hero: '' });
const feudOther = (k) => (k === 'hu' ? 'sh' : 'hu');
const feudName = (k) => `「${FEUD.LEAD[k].t}」${FEUD.LEAD[k].n}`;
Object.assign(DEED, { ev2_arms: { cls: 'evil', base: 1 }, ev2_arson: { cls: 'evil', base: 3 } });
Object.assign(DEED_N, { ev2_arms: '賣兵器給匪', ev2_arson: '放火' });
FV_STR.why.feud = '斷路幫火併時出力';

// 位置：第一次在灰窯原時找好空地（地形不變；同一批不重複）
let FEUD_POS = null;
function feudPos() {
  if (FEUD_POS || mapId() !== 'wild') return FEUD_POS;
  const used = new Set(), f = (p, r) => {
    for (let n = 0; n <= (r || 3); n++) for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== n) continue; const a = p[0] + dx, b = p[1] + dy;
      const k = K(a, b); if (inb(a, b) && !used.has(k) && !OB[k] && passable(a, b) && BIN[k] < 0 && GR[k] !== G.WATER && !entAt(a, b) && !(P.x === a && P.y === b)) { used.add(k); return [a, b]; }
    }
    return p;
  };
  const camp = (c) => ({ shed: f([c[0] - 1, c[1] - 1], 2), flag: f([c[0] + 1, c[1] - 1], 2), fire: f([c[0], c[1] + 2], 2), lead: f(c, 2), men: [[c[0] - 2, c[1] + 1], [c[0] + 2, c[1] + 1], [c[0] + 1, c[1] + 3]].map(p => f(p, 2)) });
  return (FEUD_POS = { hu: camp(FEUD_AT.camp.hu), sh: camp(FEUD_AT.camp.sh), bar: FEUD_AT.bar.map(p => f(p, 2)), post: FEUD_AT.post.map(p => f(p, 2)), watch: FEUD_AT.post.map(p => f([p[0] + 1, p[1]], 2)),
    body: FEUD_AT.body.map(p => f(p, 3)), sign: f(FEUD_AT.sign, 3), cv: f(FEUD_AT.cv, 3) });
}
const feudSideAt = (a, b) => { const A = feudPos(); return A && ['hu', 'sh'].find(k => [A[k].flag, A[k].shed].some(p => p[0] === a && p[1] === b)); };

/* ---------- 起事、階段、結局 ---------- */
function feudTry(d) {
  const X = feudX(), B = twS().reg.B; if (d - X.last < FEUD.CD || B < FEUD.B || !qqCrew()) return null;
  const camps = dySites().filter(s => s.kind === 'camp' && s.st === 'on').length;
  return ev2R('feud', d) < FEUD.P + FEUD.PC * camps ? 'huiyao' : null;
}
function feudEnter(ev, i, d) {
  const k = FEUD.ST[i][0], x = ev.d;
  if (k === 'talk') { feudX().last = d; evtLog(`【火併】窮奇寨的屠三老了，${feudName('hu')}跟${feudName('sh')}都放話要當家。岔口兩頭插上紅黃兩色的旗，路上立了拒馬和哨，商隊不敢上路。`, 'bad'); }
  if (k === 'war') evtLog('【火併】兩邊動刀了。岔口一帶夜裡有喊殺聲，路邊開始有蓋著草蓆的人。', 'bad');
  if (k === 'crown') {
    const alive = ['hu', 'sh'].filter(s => !x.razed[s]);
    x.win = alive.length === 1 ? alive[0] : (x.pw.hu + x.men.hu) - (x.pw.sh + x.men.sh) > 0 ? 'hu' : (x.pw.hu + x.men.hu) < (x.pw.sh + x.men.sh) ? 'sh' : ev2R('fdwin', d) < 0.5 ? 'hu' : 'sh';
    evtLog(`【立威】${feudName(x.win)}贏了，在岔口立了木牌、掛上${FEUD.LEAD[x.win].flag}。${FEUD.LEAD[feudOther(x.win)].n}的人散了。`, 'bad');
  }
}
function feudDay(ev, d) {
  const x = ev.d; if (feudSt(ev) !== 'war' || x.razed.hu || x.razed.sh) return;
  const p = clamp(0.5 + 0.08 * (x.pw.hu - x.pw.sh) + 0.05 * (x.men.hu - x.men.sh), 0.15, 0.85), lose = (window.EVT_ROLL ?? ev2R('fdwar', d)) < p ? 'sh' : 'hu';
  x.men[lose] = Math.max(1, x.men[lose] - 1); x.bodies = Math.min(FEUD_AT.body.length, x.bodies + 1); twShift('O', -0.5, 'huiyao');
  evtLog(`【火併】昨夜${FEUD.LEAD[feudOther(lose)].n}的人摸進${FEUD.LEAD[lose].n}的營，砍倒了一個。`, 'bad');
}
function feudEnd(ev, d) {
  const x = ev.d, X = feudX(), both = x.razed.hu && x.razed.sh, win = both ? '' : x.win || ['hu', 'sh'].find(s => !x.razed[s]);
  const hero = !!win && x.ally === win && x.help >= 1;
  if (!both) { X.boss = win; X.risk = d + FEUD.RISK - 1; }
  if (hero) { X.hero = win; P.gold += FEUD.PAY.loot; if (evIn() === 'qq') evMerit(6, '火併有功'); }
  if (x.ally && win && x.ally !== win && !evIn()) { const E = evS(); E.host.qq = (E.host.qq || 0) + QQ.GRUDGE; }   // 押錯邊：新當家記仇
  const name = both ? '一網打盡' : hero ? '功臣上位' : x.razed.hu || x.razed.sh ? '剿一留一' : win === 'hu' ? '血手當家' : '算盤當家';
  const res = both ? 'held' : name === '血手當家' ? 'grim' : 'hard';
  const me = [x.sq && `帶兵端了 ${x.sq} 處營`, x.esc && `護送商隊 ${x.esc} 趟`, x.ally && `投靠${FEUD.LEAD[x.ally].n}`, x.help && `替他出力 ${x.help} 回`, (x.sold.hu + x.sold.sh) && `賣兵器 ${x.sold.hu + x.sold.sh} 把`].filter(Boolean);
  ev2Chron(both ? '斷路幫兩個頭目火併，叫官兵一網打盡，岔口清淨了一陣。' : `斷路幫火併，${feudName(win)}當了家${hero ? '，聽說有個外人立了大功' : ''}。`);
  return { res, name, line: `斷路幫火併（${name}）。${both ? '兩處營都端了' : `${feudName(win)}當家，岔口一帶路險加倍 ${FEUD.RISK} 天`}。${me.length ? '你' + me.join('、') + '。' : '你沒有插手。'}${hero ? `分了 ${FEUD.PAY.loot} 兩贓，以後過岔口不收買路錢。` : ''}` };
}
EVT_DEFS.feud = {
  n: '斷路幫火併', stages: FEUD.ST.map(([k, n, days]) => ({ k, n, days })),
  roll: feudTry,
  start(ev, d) { const u = ev2R('fdpw', d); Object.assign(ev.d, { pw: { hu: 5 + Math.round(u * 2), sh: 6 - Math.round(u * 2) }, men: { hu: FEUD.MEN, sh: FEUD.MEN }, razed: { hu: 0, sh: 0 }, burnt: { hu: 0, sh: 0 }, fight: { hu: 0, sh: 0 },
    sold: { hu: 0, sh: 0 }, foe: { hu: 0, sh: 0 }, ally: '', help: 0, report: '', sq: 0, esc: 0, escD: -1, escOn: 0, bodies: 0, win: '' }); },
  enter: feudEnter, day: feudDay, end: feudEnd,
  dawn(d) { const X = feudX(); if (X.hero && X.boss === X.hero) qqS().paid = d; },   // 功臣過岔口不收錢
  towns: () => ['huiyao'],
  tag: (ev) => `岔口火併・${FEUD.ST[ev.st][1]}`,
  what: (ev) => ({ talk: `${feudName('hu')}和${feudName('sh')}搶當家，岔口兩頭立了營。可以報官帶兵剿、護送商隊，也可以投靠一邊。`, war: '兩邊在火併：每天輸的那邊少一個人。攻營、放火、賣兵器都會改變誰贏。', crown: `${ev.d.win ? feudName(ev.d.win) : '贏家'}在岔口立威。今天過了就定了誰當家。` })[feudSt(ev)],
  rumor: (ev) => ({ talk: '斷路幫要換當家了，雷豹跟魏九都在放話，岔口的商隊都不敢走。', war: '岔口那邊打起來了，聽說路邊躺著好幾個。', crown: '斷路幫的新當家在岔口立了牌子。' })[feudSt(ev)],
  notice: (ev) => ['岔口匪亂', ({ talk: '斷路幫兩個頭目在岔口立營火併。有膽的找鎮衙里正或破曉營百夫長報官，帶兵剿匪（端一處賞 20 兩）。南門外有商隊找人護送。', war: '岔口火併中。剿匪：找里正或破曉營百夫長，帶兵去撞營前的旗。商隊護送照舊。', crown: '斷路幫新當家在岔口立威。往岔口的人小心。' })[feudSt(ev)]],
  view(ev) {
    const x = ev.d, side = (k) => x.razed[k] ? '端了' : x.foe[k] ? `翻臉・${x.men[k]} 人` : `${x.men[k]} 人・勢 ${x.pw[k]}`;
    return ev2Num([['w_saber', `雷豹（紅）`, side('hu')], ['ui_coin', `魏九（黃）`, side('sh')], ['incense', '倒下的', x.bodies], ['w_spear', '你帶兵端的', x.sq], ['parcel', '護送', `${x.esc}／${FEUD.ESC_MAX}`],
      x.ally && ['ui_rep', '你投靠', `${FEUD.LEAD[x.ally].n}・出力 ${x.help}`], (x.sold.hu + x.sold.sh) && ['w_blade', '賣兵器', `紅 ${x.sold.hu}・黃 ${x.sold.sh}`]])
      + `<p class="note">每天火併輸的那邊少一個人；立威那天人多勢大的當家（被端的那邊直接出局）。兩處都端了是「一網打盡」；投靠的那邊贏、你出過力是「功臣上位」；端了一處是「剿一留一」；沒人管，雷豹贏是「血手當家」（買路錢漲、劫道多），魏九贏是「算盤當家」（買路錢一律四兩、黑攤貨多）。都會讓岔口一帶路險加倍 ${FEUD.RISK} 天。</p>`;
  }
};

/* ---------- 看得到的：兩色幫旗與營棚、拒馬與哨架、地上的屍首、燒掉的棚子、立威的木牌 ---------- */
EV2_OBJ.push(() => {
  const ev = feudEv(); if (!ev || mapId() !== 'wild') return [];
  const A = feudPos(), x = ev.d, k = feudSt(ev), out = [];
  for (const s of ['hu', 'sh']) {
    const C = A[s], v = s === 'hu' ? 0 : 1, gone = x.razed[s] || (k === 'crown' && x.win !== s);
    out.push([C.shed[0], C.shed[1], x.razed[s] || x.burnt[s] ? O.FEUD_BURN : O.FEUD_SHED, v]);
    if (!gone) { out.push([C.flag[0], C.flag[1], O.FEUD_FLAG, v]); out.push([C.fire[0], C.fire[1], O.DFIRE]); }
  }
  if (k !== 'crown') { A.bar.forEach(([a, b]) => out.push([a, b, O.CHEVAL])); A.post.forEach(([a, b]) => out.push([a, b, O.FEUD_POST])); }
  A.body.slice(0, x.bodies + (x.razed.hu ? 1 : 0) + (x.razed.sh ? 1 : 0)).forEach(([a, b], i) => out.push([a, b, O.FEUD_BODY, i % 2]));
  if (k === 'crown') out.push([A.sign[0], A.sign[1], O.FEUD_SIGN, x.win === 'hu' ? 0 : x.win === 'sh' ? 1 : 2]);
  return out;
});
const FEUD_LOOK = { hu: { head: 'beard', hair: '#2a2420', skin: 2, body: 'armor', cloth: '#6e2a22', pants: '#2a2622' }, sh: { head: 'hat', hair: '#3a3028', skin: 0, body: 'robe', cloth: '#6a5428', trim: '#c89a2c', hat: '#3a3028' } };
ev2Def('fe_hu', '「血手」雷豹', '斷路幫頭目', FEUD_LOOK.hu, ['「屠三那老東西該讓位了。」', '「誰擋我，就埋在岔口。」'], { lvl: 6, brave: 1, fence: 1 });
ev2Def('fe_sh', '「金算盤」魏九', '斷路幫頭目', FEUD_LOOK.sh, ['「打打殺殺，生意怎麼做？」', '「跟著我，人人有錢分。」'], { lvl: 5, brave: 1, fence: 1 });
for (const s of ['hu', 'sh']) ev2Def('fe_m_' + s, s === 'hu' ? '雷豹的嘍囉' : '魏九的嘍囉', '斷路幫的人', { head: 'hood', hair: '#2a2420', skin: 1, body: 'tunic', cloth: s === 'hu' ? '#5a2a22' : '#5a4a22', pants: '#2a2622' },
  s === 'hu' ? ['「看什麼看？」', '「紅旗的地盤。」'] : ['「黃旗的，買賣好說。」', '「九爺說了，不許亂砍人。」'], { lvl: 3, brave: 1, fence: 1 });
ev2Def('fe_watch', '放哨的', '斷路幫的人', { head: 'hood', hair: '#2a2420', skin: 2, body: 'tunic', cloth: '#4a4038', pants: '#2a2622' }, ['「站住，哪邊的？」', '「這兩天路不太平，繞著走。」'], { lvl: 3, brave: 1, fence: 1 });
ev2Def('fe_cv', '不敢上路的行商', '天星商隊', LOOK.trader, ['「岔口在火併，這車貨怎麼過得去……」'], { lvl: 2 });
ev2Def('fe_sold', '剿匪的兵', '破曉軍團', { head: 'helmet', hair: '#333', body: 'armor', cloth: MIL_RED, skin: 2 }, ['「營在哪？帶路。」', '「跟緊了。」'], { lvl: 8, brave: 1 });
EV2_ENT.push(() => {
  const ev = feudEv(), w = {}; if (!ev || mapId() !== 'wild') return w;
  const A = feudPos(), x = ev.d, k = feudSt(ev);
  for (const s of ['hu', 'sh']) {
    if (x.razed[s] || x.fight[s] || x.foe[s] || (k === 'crown' && x.win !== s)) continue;
    w['fdl_' + s] = { def: 'fe_' + s, at: A[s].lead };
    for (let i = 0; i < Math.min(x.men[s], 3); i++) w[`fdm_${s}_${i}`] = { def: 'fe_m_' + s, at: A[s].men[i] };
  }
  if (k !== 'crown') A.watch.forEach((at, i) => (w['fdw' + i] = { def: 'fe_watch', at }));
  if (k !== 'crown' && !x.escOn && x.escD !== day() && x.esc < FEUD.ESC_MAX) w.fdcv = { def: 'fe_cv', at: A.cv };
  return w;
});
const feudSide = (e) => e.ev2 && /^fd[lm]_/.test(e.ev2) ? e.ev2.split('_')[1] : null;

/* ---------- 攻營：營裡的人變成敵人（照 evil_qq.js qqFight）；打光了算端掉 ---------- */
function feudRaid(s) {
  const ev = feudEv(); if (!ev) return; const x = ev.d; x.fight[s] = 1;
  for (const e of S.ents.slice()) {
    if (e.dead || feudSide(e) !== s) continue;
    const f = spawnFoe(/^fdl_/.test(e.ev2) ? 'qq_tou' : 'bandit', e.x, e.y); f.fdC = s; e.gone = e.dead = 1; alertFoe(f);
  }
  S.ents = S.ents.filter(e => !(e.ev2 && e.gone));
  if (!S.ents.some(e => e.fdC === s && !e.dead)) return feudRazed(s);   // 不在灰窯原（測試）：當場算端了
  if (HEAD) headClose(); UI.stopAuto(); log(`${FEUD.LEAD[s].n}的人抄起傢伙衝了過來！`, 'bad'); UI.refresh();
}
function feudRazed(s) {
  const ev = feudEv(); if (!ev || ev.d.razed[s]) return; const x = ev.d, R = twS().reg;
  x.razed[s] = 1; x.men[s] = 0; R.crew = Math.max(0, R.crew - 1); townShift('B', -3);
  const sq = S.ents.some(e => e.fdSq && !e.dead);
  if (sq) { x.sq++; const p = ev2Pay('huiyao', FEUD.PAY.raid); facRep('dawn', 3, '剿斷路幫'); log(`${FEUD.LEAD[s].n}的營端了。鎮衙賞了 ${p} 兩。`, 'good'); }
  if (x.ally && x.ally !== s) { x.help += 2; x.pw[x.ally] += FEUD.HIT; log(`你替${FEUD.LEAD[x.ally].n}端了${FEUD.LEAD[s].n}的營。`, 'crime'); }
  else { lawDeed('clear_camp', true); favorAdd(1, 'feud', 'huiyao'); }
  evtLog(`【火併】${feudName(s)}的營被端了。`, 'good');
  if (x.razed.hu && x.razed.sh) evtEnd(ev, day());
  UI.refresh();
}
KILL_HOOKS.push((e) => {
  const ev = feudEv(); if (!ev) return;
  if (e.fdC && !S.ents.some(o => o !== e && o.fdC === e.fdC && !o.dead)) feudRazed(e.fdC);
  if (e.fdEsc && !S.ents.some(o => o !== e && o.fdEsc && !o.dead)) {
    const x = ev.d; x.escOn = 0; x.esc++; x.escD = day(); P.gold += FEUD.PAY.esc; facRep('star', 2, '護送商隊'); lawDeed('escort_done', true);
    log(`攔路的打跑了，商隊平安過了岔口。行商塞給你 ${FEUD.PAY.esc} 兩。`, 'good'); UI.refresh();
  }
});
const feudSquad = () => S.ents.filter(e => e.fdSq && !e.dead);
// 兵：跟著你走（game.js followTurn），事完了收掉
{ const NS0 = npcSync; npcSync = function () { NS0(); if (S && S.ents && !feudEv() && S.ents.some(e => e.fdSq)) S.ents = S.ents.filter(e => !e.fdSq); }; }

ODEF[O.FEUD_FLAG].hint = (k, a, b) => {
  const ev = feudEv(), s = feudSideAt(a, b); if (!ev || !s) return { how: '撞上去', act: '看', t: '', st: '斷路幫的旗', off: true, need: '' };
  const x = ev.d, n = FEUD.LEAD[s].n;
  if (x.ally === s) return { how: '撞上去', act: '看', t: '', st: `${n}的營，自己人`, off: true, need: '' };
  return ev2H('攻營', '', `${n}的營・${x.men[s] + 1} 個人${feudSquad().length ? `・帶著 ${feudSquad().length} 個兵` : x.ally ? `・替${FEUD.LEAD[x.ally].n}打` : '・一個人去很險'}`);
};
ODEF[O.FEUD_FLAG].go = (a, b) => {
  const ev = feudEv(), s = feudSideAt(a, b); if (!ev || !s || ev.d.razed[s]) return;
  if (ev.d.ally === s) return log(`${FEUD.LEAD[s].n}的營，自己人。`);
  UI.choice(`${FEUD.LEAD[s].n}的營`, `${FEUD.LEAD[s].flag}底下坐著${ev.d.men[s] + 1} 個人，刀都擱在手邊。${feudSquad().length ? '身後的兵已經拔了刀。' : ''}`, [['攻營', () => feudRaid(s)]]);
};
ODEF[O.FEUD_SHED].hint = (k, a, b) => {
  const ev = feudEv(), s = feudSideAt(a, b); if (!ev || !s) return { how: '撞上去', act: '看', t: '', st: '斷路幫的營棚', off: true, need: '' };
  const x = ev.d; if (x.ally && x.ally !== s) return ev2H('放火', '半小時', `燒了${FEUD.LEAD[s].n}少一截勢力・夜裡比較不會被看見・看見了就打起來`);
  return { how: '撞上去', act: '放火', t: '', st: `${FEUD.LEAD[s].n}的營棚`, off: true, need: x.ally === s ? '自己人的棚' : '沒人叫你燒・先投靠另一邊的頭目' };
};
ODEF[O.FEUD_SHED].go = (a, b) => {
  const ev = feudEv(), s = feudSideAt(a, b); if (!ev || !s) return; const x = ev.d; if (!x.ally || x.ally === s || x.burnt[s]) return;
  actRing(30, '放火', () => {
    passTime(30, {}); if (S.over) return; const seen = spotted({}).length > 0;
    lawDeed('ev2_arson', seen); x.burnt[s] = 1; x.pw[s] -= FEUD.BURN; x.help++;
    if (seen) { log(`火才點起來，${FEUD.LEAD[s].n}的人就看見了你！`, 'crime'); feudRaid(s); }
    else log(`你在${FEUD.LEAD[s].n}的營棚底下點了火，油布轟地燒起來。沒人看見是誰。`, 'crime');
    UI.refresh();
  }, { crime: 1 });
};
for (const o of ['FEUD_BURN', 'FEUD_BODY', 'FEUD_SIGN', 'FEUD_POST']) ODEF[O[o]].hint = () => ({ how: '撞上去', act: '看', t: '', st: ODEF[O[o]].t, off: true, need: '' });

/* ---------- 頭目：問話、投靠、差事、賣兵器；行商：護送 ---------- */
Object.assign(HB, { fe_ask: ['ui_talk', '問話'], fe_join: ['ui_rep', '投靠'], fe_job: ['ui_quest', '差事'], fe_sell: ['w_blade', '賣兵器'], fe_esc: ['parcel', '護送'], fe_report: ['w_spear', '報官剿匪'] });
const feudArm = () => qqArms()[0];
const feudPrice = (it) => Math.round(ITEMS[it.id].v * FEUD.ARMS);
function feudLeadHead(e) {
  const s = feudSide(e), n = FEUD.LEAD[s].n, o = feudOther(s);
  headOpen({ kind: 'ent', e, line: pick(DEF[e.def].lines),
    rows() {
      const x = feudEv().d, w = feudArm(), r = [{ act: 'fe_ask', label: '問話' }];
      if (!x.ally && !x.report) r.push({ act: 'fe_join', label: `投靠${n}`, extra: '幫他打贏・贏了你是功臣', cls: 'crime' });
      if (x.ally === s) r.push({ act: 'fe_job', label: '討差事' });
      r.push({ act: 'fe_sell', label: '賣兵器', extra: w ? `${ITEMS[w.id].n}・${feudPrice(w)} 兩${x.sold[o] ? '・賣過對面，小心' : ''}` : '身上沒有多的兵器', dis: !w, cls: 'crime' }, { act: 'ev2_bye', label: '走開' });
      return [r];
    },
    on: {
      fe_ask() { this.line = s === 'hu' ? `「屠三老了，窮奇寨要一個鎮得住的人。魏九那算盤精？他只配給我管帳。」` : `「雷豹那莽夫當家，斷路幫遲早被官兵剿光。跟著我，買路錢收得規規矩矩，大家有飯吃。」`; headRender(); },
      fe_join() { const x = feudEv().d; if (x.ally || x.report) return; x.ally = s; this.line = `「好！從今天起你是${n}的人。去把${FEUD.LEAD[o].n}的營端了，或者夜裡燒了他的棚。」`; lawDeed('consort', false); log(`你投靠了${feudName(s)}。`, 'crime'); headRender(); UI.refresh(); },
      fe_job() { const x = feudEv().d; this.line = x.razed[o] ? '「對面完了。等著立威分錢吧。」' : `「${FEUD.LEAD[o].n}的營在${FEUD.LEAD[o].side}。撞他的旗就打，燒他的棚就跑。」`; headRender(); },
      fe_sell() {
        const x = feudEv().d, w = feudArm(); if (!w) return; const p = feudPrice(w);
        qqTake([w], 1); P.gold += p; x.sold[s]++; lawDeed('ev2_arms', true); log(`你把一把${ITEMS[w.id].n}以 ${p} 兩賣給${n}的人。`, 'crime');
        if (x.sold[o] && ev2U() < FEUD.CAUGHT) { x.foe[s] = 1; headClose(); say(e, '「你也賣給對面？！拿下他！」'); log(`${n}認出了你賣給${FEUD.LEAD[o].n}的那批貨，翻臉了！`, 'bad'); feudRaid(s); return; }
        this.line = '「好貨。還有的話儘管拿來。」'; headRender(); UI.refresh();
      },
      ev2_bye() { headClose(); }
    } });
}
DEF.fe_hu.head = DEF.fe_sh.head = feudLeadHead;
DEF.fe_cv.head = (e) => headOpen({ kind: 'ent', e, line: '「岔口在火併，這車貨過不去。好漢送我一程？錢好說。」',
  rows() { return [[{ act: 'fe_esc', label: '護送一程', extra: `2 小時・路上會被攔・${FEUD.PAY.esc} 兩` }, { act: 'ev2_bye', label: '走開' }]]; },
  on: {
    fe_esc() { const ev = feudEv(); if (!ev) return; headClose(); ev2Work(120, '護送', () => {
      const x = ev.d; x.escOn = 1;
      for (let i = 0; i < 2; i++) { const p = ev2Free(P.x + (i ? 3 : -3), P.y + 1, 3) || [P.x, P.y + 2], f = spawnFoe('bandit', p[0], p[1]); f.fdEsc = 1; alertFoe(f); }
      UI.stopAuto(); log('走到岔口，草裡跳出兩個斷路幫的人：「車留下！」', 'bad');
    }); },
    ev2_bye() { headClose(); }
  } });
// 報官：灰窯鎮衙的里正、破曉營百夫長頭上
WK_TALK.push((e) => { const ev = feudEv(); return ev && (e.def === 'np_zhou' || e.def === 'px_bai') && feudSt(ev) !== 'crown' && !ev.d.report && !ev.d.ally ? [{ act: 'fe_report', label: '報官剿匪', extra: '帶三個兵去端岔口的營' }] : []; });
WK_ON.fe_report = function (e) {
  const ev = feudEv(); if (!ev || ev.d.report) return; ev.d.report = e.def;
  for (let i = 0; i < 3; i++) { const m = mkNpc(DEF.fe_sold); Object.assign(m, { id: 'fdsq' + i + '_' + day(), fdSq: 1, follow: 1 }); placeNear(m, P.x + [-1, 1, 0][i], P.y + 1); S.ents.push(m); }
  this.line = '「斷路幫狗咬狗，正好一鍋端。撥三個兵給你，帶他們去撞營前的旗。」'; headRender();
  log('三個兵跟上了你。帶他們到岔口的營，撞營前的旗就打。', 'good'); UI.refresh();
};

/* ---------- 不管的後果：路險加倍、新當家 ---------- */
const feudRisk = () => !!(S && S.evt && S.evt.x && S.evt.x.fd && feudX().risk >= day());
{ const W0 = dyEvW; dyEvW = function (k) { const r = W0(k); if (r && (k === 'trader' || k === 'biao') && S.evt && S.evt.x && S.evt.x.fd) r.w *= (feudRisk() ? 2 : 1) * (feudX().boss === 'hu' ? 1.5 : 1); return r; }; }
{ const C0 = pCamp; pCamp = function (b) { return C0(b) * (feudRisk() && (b === 'gd' || b === 'yj') ? 2 : 1); }; }
const FEUD_FEE0 = [QQ.FEE, QQ.FEE_HI], FEUD_BOSS0 = DEF.qq_boss.n;
function feudApply() {
  const X = S && S.evt && S.evt.x && S.evt.x.fd, b = X ? X.boss : '';
  [QQ.FEE, QQ.FEE_HI] = b === 'hu' ? [FEUD_FEE0[0] + 2, FEUD_FEE0[1] + 3] : b === 'sh' ? [4, 4] : FEUD_FEE0;
  DEF.qq_boss.n = b ? `窮奇當家・${FEUD.LEAD[b].n}` : FEUD_BOSS0;
}
{ const NS0 = npcSync; npcSync = function () { if (S && OBJSPR && !OBJSPR[O.FEUD_FLAG]) buildEv3Sprites(); NS0(); feudApply(); }; }
// 魏九當家：黑攤多擺幾樣貨
{ const R0 = restock; restock = function () {
  R0(); if (!S.evt || !S.evt.x || !S.evt.x.fd || feudX().boss !== 'sh' || !S.shops.heitan_0) return;
  for (const [id, n] of [['pot_hp', 2], ['antidote', 2], ['ration', 3], ['poison_oil', 1]]) if (ITEMS[id] && !S.shops.heitan_0.some(r => r.id === id)) S.shops.heitan_0.push({ id, n });
}; }
