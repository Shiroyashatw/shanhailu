'use strict';
/* 第 51 批 N2 看見與反應：鎮民看見你的樣子（亮兵器、惡名、通緝、沒穿衣服、一身血、騎乘）、鎮上的野獸、火、倒地的人、有人被打被偷，照性情做不同的事。
 * 每拍全圖只掃一次（wgfNow），每人只做距離比較；6–7 格內才算視線。決定記在 e._rx（底線開頭，不進存檔），10 分鐘不重算；同一件事看了三回（半小時）就習慣一小時。
 * 做什麼只有幾種動作：away 退到 r 格外、stare 停下盯著（r：貼近就退）、go 走到 r 格內、shield 擋在苦主旁、home 回家、post 站回攤後、turn 背過身。
 * 差役不歸這裡（law.js、safe.js）；孩子一律往家跑（child.js 的 kidHome）；罪名、通緝、好感的數字都不動。
 * 開關 window.WG_OFF；總開關 WN_OFF。 */
const WGF = { SEE: 6, FOE: 7, KEEP: 10, TIRED: 3, REST: 60, SAY: 120, TALK: 2, CRIME: 20, WAKE: .02, BLOOD: 40 };
const wgfOn = () => !window.WN_OFF && !window.WG_OFF;

/* ---------- 頭上的短話：性情不在表上的只出圖示 ---------- */
const WGF_SAY = {
  armed: { hot: ['刀收起來！', '想打架？'], frank: ['拿刀做什麼？', '練武去外頭練。'], mild: ['收起來吧，嚇著人了。', '有話好說。'], stingy: ['（護住東西）'] },
  infamy: { hot: ['還敢來這裡！', '看什麼看！'], frank: ['你就是那個人？', '聽過你的名聲。'], mild: ['回頭還來得及。', '少造點孽吧。'], stingy: ['（護住東西）'] },
  wanted: { hot: ['告示上就是你！', '不怕差役？'], frank: ['榜上那個是你吧？', '外頭在找你。'], mild: ['去自首吧。', '別再躲了。'], stingy: ['（護住東西）'] },
  naked: { hot: ['成何體統！', '衣服穿上！'], frank: ['衣服呢？', '你不冷嗎？'], mild: ['披件衣服吧。', '當心著涼。'] },
  blood: { hot: ['一身血，離遠點！', '別靠過來！'], frank: ['這身血哪來的？', '跟誰動手了？'], mild: ['先把血擦擦。', '受傷了嗎？'] },
  ride: { hot: ['騎慢點！', '不長眼啊！'], frank: ['跑這麼急？', '慢點騎。'], mild: ['當心，別撞著人。', '慢些慢些。'] },
  beast: { hot: ['把那東西牽走！', '牠咬人怎麼辦？'], frank: ['這是什麼獸？', '哪裡抓來的？'], mild: ['拴好牠吧。', '別嚇著人。'] },
  grudge: { hot: ['還有臉來！', '滾遠點！'] },
  foe: { timid: ['救命啊！', '快跑！'], alert: ['有野獸！', '關門！快關門！'], hot: ['差役呢？快來！', '打牠！'], frank: ['大家退開！', '別擠，往後退！'], mild: ['別靠近牠。', '小心，小心！'], brave: ['退後，我來擋！', '別過來！'] },
  fire: { hot: ['走水了！', '快提水！'], frank: ['走水了！', '拿水來！'], alert: ['有火！', '走水了！'], mild: ['離火遠點。', '小心火！'] },
  down: { mild: ['醒醒！', '傷得重不重？'] },
  hit: { hot: ['住手！', '你敢再動手！'], frank: ['夠了，別打了！', '有話好說！'], mild: ['傷到哪了？', '我扶你。'], alert: ['我去叫差役！', '差爺！差爺！'], brave: ['住手！', '衝著我來！'] },
  theft: { hot: ['抓賊！', '手放下！'], frank: ['我都看見了！', '東西放回去！'], mild: ['還給人家吧。', '何苦呢。'], alert: ['我去叫差役！', '差爺！有賊！'], brave: ['抓賊！', '站住！'] }
};
const WGF_ICON = { timid: '！', alert: '！', hot: '！', frank: '！', brave: '！', muddle: '？', mild: '…', stingy: '…', quiet: '…' };

/* ---------- 每拍一次：你的樣子、附近的怪、火、倒地的人 ---------- */
let WGF_C = {}, WGF_KILL = -1e9;
KILL_HOOKS.push(() => { WGF_KILL = S.t; });
// 會嚇人的怪：獵物、捕捉的對象、比武與鬥坑的對手不算
const wgfWild = (m) => { const F = FOE[m.mon]; return !!F && !F.prey && !m.zq && !m.dun && !m.follow && !m.tnMe && m.tnB === undefined && !m.pitMe && m.pitB === undefined && !m.qgSpar; };
// 你現在哪裡惹眼：[多嚴重 1–3, 為什麼]
function wgfLook() {
  if (P.shadow > 0 || (typeof tutCur === 'function' && tutCur())) return null;
  const L = [], k = kTier(P.karma), w = jurHere() === 'wang' ? P.wanted || 0 : 0;
  if (k === 'xiong') L.push([3, 'infamy']); else if (k === 'bad') L.push([1, 'infamy']);
  if (w) L.push([w >= 2 ? 3 : 1, 'wanted']);
  if (P.stance && inTown(P.x, P.y)) L.push([2, 'armed']);
  if (mountRiding()) L.push((S.mount.k || 'horse') === 'horse' ? [1, 'ride'] : [2, 'beast']);
  if (!eqItem('chest')) L.push([1, 'naked']);
  if (P.bleed > 0 || (S.t >= WGF_KILL && S.t - WGF_KILL < WGF.BLOOD)) L.push([1, 'blood']);
  return L.length ? L.sort((a, b) => b[0] - a[0])[0] : null;
}
function wgfNow() {
  const c = WGF_C;
  if (c.t === S.t && c.s === S && c.m === CUR_MAP && c.st === P.stance) return c;
  const n = WGF_C = { t: S.t, s: S, m: CUR_MAP, st: P.stance, look: wgfLook(), good: ['good', 'yi'].includes(kTier(P.karma)), see: P.shadow > 0 ? 0 : xeThick() ? XE.LAW : WGF.SEE, foes: [], downs: [], fires: [], talk: 0, pf: 0 };
  for (const e of S.ents) {
    if (e.k === 'mon') { if (!e.dead && wgfWild(e)) n.foes.push(e); }
    else if (e.k === 'npc') { if (e.def === 'stir_boar') { if (!e.dead && e.sr === 'boar') n.foes.push(e); } else if (!e.gone && !e.dead && e.down) n.downs.push(e); }
  }
  if (EL_NF) for (const q of EL_AT.values()) if (q.f === 'fire') n.fires.push({ x: q.k % MW, y: (q.k / MW) | 0 });
  // 離鎮民遠的野獸先濾掉：野地的怪不必每個人都比一次
  if (n.foes.length) n.foes = n.foes.filter(m => S.ents.some(e => e.k === 'npc' && Math.abs(e.x - m.x) + Math.abs(e.y - m.y) <= WGF.FOE));
  n.calm = !n.look && !n.foes.length && !n.fires.length && !n.downs.length;
  return n;
}

/* ---------- 動作 ---------- */
function wgfFace(e, at, back) { if (at.x !== e.x) e.fx = (at.x > e.x) !== !!back ? 1 : -1; e.up = Math.abs(at.y - e.y) > Math.abs(at.x - e.x) && (at.y < e.y) !== !!back ? 1 : 0; }
function wgfSay(e, why, who) {
  const s = e._rs || (e._rs = {}); if (s[why] > S.t || P._away) return; s[why] = S.t + WGF.SAY;
  const L = (WGF_SAY[why] || {})[who], c = wgfNow();
  if (L && c.talk < WGF.TALK) { c.talk++; UI.emote(e, L[(strH(e.id) + day()) % L.length]); } else UI.emote(e, WGF_ICON[who] || '！');
}
// 走一步過去；要重新找路的每拍全圖只排一個人（還沒排到回 null，走不過去回 false）
function wgfStep(e, x, y) {
  const c = wgfNow(); if (!(e._path && e._path.length && e._pt === K(x, y))) { if (c.pf) return null; c.pf = 1; }
  return stepTo(e, x, y, 3000);
}
const wgfAway = (e, at) => { const s = awayFrom(e, at); if (s) moveEnt(e, s[0], s[1]); };
const wgfBed = (d) => d.bed || (d.twd || d.xam ? null : d.pos);
// 照 e._rx 做這一拍；回 true＝這一拍處理完了
function wgfDo(e, d, r) {
  const at = r.at, q = at ? mdist(e, at) : 0;
  switch (r.v) {
    case 'away': if (q > r.r + 1) return false; if (q < r.r) wgfAway(e, at); wgfFace(e, at, r.back); return true;
    case 'stare': if (q <= (r.r || 0)) wgfAway(e, at); wgfFace(e, at); return true;
    case 'turn': wgfFace(e, at, 1); return true;
    // 走不過去就站著看，不必每拍再找一次路
    case 'go': if (q <= r.r) wgfFace(e, at); else if (wgfStep(e, at.x, at.y) === false) r.v = 'stare'; return true;
    case 'shield': if (q > 12) { r.v = 'stare'; r.at = P; } else if (q > 1) wgfStep(e, at.x, at.y); else wgfFace(e, P); return true;
    case 'post': { const a = anchorOf(d, folkHour(d)); if (e.x !== a[1] || e.y !== a[2]) wgfStep(e, a[1], a[2]); else wgfFace(e, at); return true; }
    case 'home': {
      const b = wgfBed(d); if (e.x === b[0] && e.y === b[1]) return !(d.sleep && inHours(folkHour(d), d.sleep));
      if (at && q <= 4 && Math.abs(b[0] - at.x) + Math.abs(b[1] - at.y) < q) { wgfAway(e, at); return true; }
      if (OB[K(b[0], b[1])] === O.BED) e._bed = K(b[0], b[1]);
      if (!wgfStep(e, b[0], b[1]) && at) wgfAway(e, at); return true;
    }
  }
  return false;
}
function wgfSet(e, d, why, who, r, mins) { r.why = why; r.until = S.t + (mins || WGF.KEEP); e._rx = r; if (r.v !== 'none') { e._path = null; if (r.v !== 'post' || WGF_SAY[why]) wgfSay(e, why, who); } return r; }
// 孩子：往家跑，到家待著；臨時來逛的沒有家，跑遠一點
function wgfKid(e, d, at, mins) {
  if (d.bed) { e.kidHome = S.t + mins; wgfSet(e, d, 'kid', 'timid', { v: 'home' }, mins); } else wgfSet(e, d, 'kid', 'timid', { v: 'away', at, r: 9 }, mins);
}
const wgfWho = (d) => (d.brave ? 'brave' : folkTemper(d));

/* ---------- 被通緝：說的話與報信 ---------- */
// [通緝那一檔, 重犯以上]；嫌疑只是多看你一眼
const WGF_WANTED = {
  look: ['（多看了你一眼。）', '（欲言又止。）', '最近有人問起你。'],
  friend: [['（壓低聲音）快走，差役在找你。', '（壓低聲音）從後頭出去。', '我當沒看見你。快走。'], ['（壓低聲音）你怎麼還敢來？', '（壓低聲音）別走大街，快出城。', '風聲緊，先躲一陣。']],
  alert: [['我認得告示上的臉。', '你別動，我不想惹事。'], ['（眼睛直往街口瞟。）', '差役就快到了。']],
  muddle: [['你……是不是在哪張紙上？', '咦，你很面熟啊。'], ['告示？什麼告示？', '好多人在找你，請吃飯嗎？']],
  timid: [['離、離我遠一點。', '我什麼都不知道！'], ['別、別過來！', '東西都給你，別傷人！']],
  hot: [['（瞪著你）你還有臉站在這？', '滾，別髒了我的地方。'], ['（瞪著你）我不怕你。', '早晚有人收拾你！']],
  frank: [['告示上那個是你吧？', '犯了事就去了結。'], ['你這回事情大了。', '我不攔你，也不幫你。']],
  stingy: [['別把差役招到我這兒。', '你欠官府的，可別算我頭上。'], ['你的賞銀可不少。', '（把錢袋往懷裡塞。）']],
  mild: [['去衙門說清楚吧。', '繳了罰金就沒事了。'], ['回頭吧，還來得及。', '別再傷人了。']],
  quiet: [['……', '（搖搖頭，轉過身去。）'], ['（退了一步，沒說話。）', '……你走吧。']],
  kid: ['（躲到柱子後面。）', '娘說不能跟你說話。']
};
const wgfDark = (d) => !!(d.fence || (d.shop && SHOPS[d.shop] && SHOPS[d.shop].fence));
// 只是嫌疑：交談照平常那幾層走（lines.js、road_folk.js 問這裡）
const wgfHush = () => P.wanted > 0 && !(P.wanted === 1 && wgfOn());
// 交談時的那一句（game.js talkLine 問這裡）；回空的＝照平常說話
function wgfWanted(e, d) {
  if (!wgfOn()) return pick(GENERIC.scared);
  // 自己沒有話可接的，不能回空
  const own = (d.lines || []).length; if (wgfDark(d) && own) return '';
  if (childIs(e)) return pick(WGF_WANTED.kid);
  const w = P.wanted, i = w >= 3 ? 1 : 0;
  if (w === 1 || wgfDark(d)) return !own || rnd() < .5 ? pick(WGF_WANTED.look) : '';
  if (e.aff >= REL.TIERS.known) return pick(WGF_WANTED.friend[i]);
  return pick(WGF_WANTED[folkTemper(d)][i]);
}
// 警覺的去報信：走 law.js 原本那套（_rep 跑去找差役、差役 _call 趕來）。每人一天一次，兩小時內只有一個人去；差役已經在找你就不必
let WGF_TOLD = {};
function wgfTell(e) {
  if (e._inf === day() || !inTown(P.x, P.y) || (WGF_TOLD.s === S && WGF_TOLD.t > S.t)) return false;
  const g = nearestGuard(e.x, e.y); if (!g || g._law || S.ents.some(x => x._call || x._law) || mdist(g, e) <= 2) return false;
  e._inf = day(); WGF_TOLD = { s: S, t: S.t + 120 };
  e._rep = S.t + 120; e._repTo = [g.x, g.y]; e._repG = g.id; e.st = 'f'; e.anger = 25; e._path = null;
  g._call = [P.x, P.y]; g._callT = S.t + 120; UI.emote(e, '差爺！人在這兒！'); log(`${eName(e)}認出了你，跑去叫${eName(g)}。`, 'bad'); return true;
}

/* ---------- 看見你 ---------- */
function wgfPlayer(e, d, c) {
  const grudge = e.aff <= -30, friend = e.aff >= 50, K0 = c.look; if (!K0 && !grudge && !(friend && e._nod !== day())) return null;
  const q = mdist(e, P); if (!c.see || q > c.see || !los(e.x, e.y, P.x, P.y)) return null;
  if (childIs(e)) { if (K0 && (K0[0] >= 2 || K0[1] === 'infamy')) wgfKid(e, d, P, 60); return e._rx; }
  const lv = K0 ? K0[0] : 0, t = folkTemper(d);
  if (K0 && K0[1] === 'wanted' && lv === 3 && t === 'alert' && !d.shop && e.aff < REL.TIERS.known && wgfTell(e)) return { v: 'gone' };
  if (friend && lv < 3) {
    if (e._nod === day()) return null;
    e._nod = day(); UI.emote(e, ['frank', 'mild', 'hot'].includes(t) ? '（招招手）' : '（點點頭）'); return wgfSet(e, d, 'nod', '', { v: 'none' }, 2);
  }
  if (!K0 && !grudge) return null;
  const why = K0 ? K0[1] : 'grudge'; if (e._tw === why && e._tq > S.t) return null;
  if (e._tw !== why) { e._tw = why; e._tn = 0; } if (++e._tn >= WGF.TIRED) { e._tn = 0; e._tq = S.t + WGF.KEEP + WGF.REST; }
  const hard = lv >= 2, soft = c.good && why === 'armed', N = { v: 'none' };
  let r;
  if (!K0) r = t === 'timid' && !d.brave && !d.shop ? { v: 'away', at: P, r: 5 } : t === 'hot' ? { v: 'stare', at: P } : { v: 'turn', at: P };
  else if (t === 'muddle') r = N;
  // 只是嫌疑：多看你一眼就算了
  else if (why === 'wanted' && lv === 1) { r = ['alert', 'hot', 'mild'].includes(t) ? { v: 'stare', at: P } : N; e._tq = S.t + WGF.REST; e._rx = Object.assign(r, { why, until: S.t + (r === N ? WGF.REST : 4) }); if (r !== N) UI.emote(e, '…'); return r; }
  else if (t === 'timid') r = soft ? N : { v: 'away', at: P, r: hard ? 5 : 3 };
  else if (t === 'quiet') r = { v: 'away', at: P, r: hard ? 7 : 4, back: 1 };
  else if (t === 'stingy') r = d.shop ? { v: 'post', at: P } : { v: 'away', at: P, r: 3 };
  else if (t === 'frank') r = wr('see:' + d.id, day(), 1) < .6 ? { v: 'go', at: P, r: 2 } : N;
  else r = { v: 'stare', at: P, r: t === 'alert' && !d.brave && !d.shop ? 2 : 0 };
  // 膽大的不退；店主不離店
  if ((d.brave || d.shop) && (r.v === 'away' || r.v === 'go')) r = { v: 'stare', at: P };
  return wgfSet(e, d, why, t, r);
}

/* ---------- 野獸、火、倒地的人 ---------- */
function wgfNear(L, e, R) { let b = null, bd = R + 1; for (const m of L) { const q = mdist(m, e); if (q < bd && m !== e && los(e.x, e.y, m.x, m.y)) { bd = q; b = m; } } return b; }
// 路邊紮營的劫匪、守著窩的獸一直在那裡：同一夥看了三回就習慣一小時、照走自己的路（不然退開、走近、再退開，整夜回不了家）。鎮裡的、孩子照樣每次都躲
function wgfUsed(e, m) {
  if (inTown(m.x, m.y) || childIs(e)) return false;
  const id = m.bt ?? m.site ?? m.lair ?? m.id;   // 同一夥、同一窩、同一張懸賞的算同一個
  // 各夥分開記 [看了幾回, 習慣到幾時]：同一條路上有兩夥時才不會互相洗掉
  if (!e._fm || Object.keys(e._fm).length > 8) e._fm = {}; const q = e._fm[id] || (e._fm[id] = [0, 0]);
  if (q[1] > S.t) return true; if (++q[0] > WGF.TIRED) { q[0] = 0; q[1] = S.t + WGF.REST; return true; } return false;
}
function wgfFoe(e, d, m) {
  if (childIs(e)) return wgfKid(e, d, m, 30);
  const w = wgfWho(d), q = mdist(e, m), set = (r) => wgfSet(e, d, 'foe', w, r);
  // 鎮裡進了野獸：看見的人一喊，最近的差役趕過來（safe.js guardFight 看 _fc）
  if (m.k === 'mon' && inTown(m.x, m.y)) { const g = nearestGuard(m.x, m.y); if (g && !(g._fc > S.t)) g._fc = S.t + 60; }
  // 膽大的只在鎮裡、官道上擋；獵棚、野營的人見慣了，照做自己的事
  if (w === 'brave' && !inTown(e.x, e.y) && !onGuandao(e.x, e.y)) return null;
  if (w === 'brave') return set({ v: 'go', at: m, r: 2 });
  if (d.shop) return set(q <= 2 ? { v: 'away', at: m, r: 3 } : { v: 'stare', at: m, r: 2 });
  if (w === 'timid') return set(wgfBed(d) ? { v: 'home', at: m } : { v: 'away', at: m, r: 9 });
  if (w === 'muddle') return set(q <= 3 ? { v: 'away', at: m, r: 4 } : { v: 'stare', at: m, r: 3 });
  return set({ v: 'away', at: m, r: w === 'hot' ? 5 : w === 'quiet' ? 8 : 6, back: w === 'quiet' });
}
function wgfFire(e, d, f) {
  if (childIs(e)) return wgfKid(e, d, f, 30);
  const w = folkTemper(d); wgfSet(e, d, 'fire', w, w === 'timid' && !d.shop && wgfBed(d) ? { v: 'home', at: f } : { v: 'away', at: f, r: d.shop || d.brave ? 2 : w === 'muddle' ? 3 : 5 });
}
function wgfDown(e, d, o) {
  e._rd = o.id; const w = folkTemper(d);
  if (childIs(e)) return wgfKid(e, d, o, 30);
  const r = d.shop ? (['timid', 'quiet', 'muddle'].includes(w) ? null : { v: 'stare', at: o }) : w === 'mild' ? { v: 'go', at: o, r: 1 } : w === 'timid' ? { v: 'away', at: o, r: 4 } : w === 'quiet' ? { v: 'away', at: o, r: 3, back: 1 } : w === 'alert' ? { v: 'stare', at: o } : null;
  if (r) wgfSet(e, d, 'down', w, r);
}

npcActAdd(10, function wgfTurn(e, d) {
  if (e.st !== 'n' || d.guard || P._away || !wgfOn()) return false;
  const c = WGF_C.t === S.t && WGF_C.s === S && WGF_C.m === CUR_MAP && WGF_C.st === P.stance ? WGF_C : wgfNow(); let r = e._rx;
  // 平靜的時候（附近什麼事都沒有，他對你也沒特別的好惡）到這裡就回
  if (!r && c.calm && e.aff > -30 && (e.aff < 50 || e._nod === day())) return false;
  if (HEAD && HEAD.e === e) return !!r;
  if (r && (r.until <= S.t || (r.at && r.at !== P && r.why !== 'down' && !r.dead && r.at.dead))) r = e._rx = null;
  const busy = r && (r.why === 'hit' || r.why === 'theft' || r.why === 'kid');
  if (c.foes.length && !(r && (r.why === 'foe' || r.why === 'kid'))) { const m = wgfNear(c.foes, e, WGF.FOE); if (m && !wgfUsed(e, m)) { wgfFoe(e, d, m); r = e._rx; } }
  if (!r && c.fires.length) { const f = wgfNear(c.fires, e, 4); if (f) { wgfFire(e, d, f); r = e._rx; } }
  if (!busy && !(r && (r.why === 'foe' || r.why === 'fire' || r.why === 'down')) && c.downs.length) { const o = wgfNear(c.downs, e, 6); if (o && e._rd !== o.id) { wgfDown(e, d, o); r = e._rx; } }
  if (!r && !wgfDark(d)) r = wgfPlayer(e, d, c);
  return r ? r.v === 'gone' || wgfDo(e, d, r) : false;
});

/* ---------- 目擊打人、偷竊 ---------- */
const WGF_HIT = new Set(['assault', 'kill_innocent', 'rob']), WGF_THEFT = new Set(['steal', 'lock', 'holy']);
// ws：目擊者；shouter：去報官的那個（他照 law.js 跑）；told：差役已經知道了
function wgWitness(ws, kind, victim, shouter, told) {
  const hit = WGF_HIT.has(kind), why = hit ? 'hit' : 'theft', g = told && nearestGuard(P.x, P.y), dead = victim && victim.dead ? 1 : 0, skip = (e) => e === victim || e === shouter || e.dead || e.down || e.follow || e.st !== 'n' || DEF[e.def].guard;
  const act = (e, r, who) => { if (r) { if (dead) r.dead = 1; wgfSet(e, DEF[e.def], why, who, r, WGF.CRIME); } };
  for (const e of ws) {
    if (skip(e)) continue;
    const d = DEF[e.def], w = wgfWho(d), t = folkTemper(d), back = victim && !d.shop;
    // 剛才「別過頭去，裝作沒看見」的（law.js）：背過身，不出聲
    if (e._hush === S.t && !hit) { act(e, t === 'quiet' && !d.shop ? { v: 'away', at: P, r: 7, back: 1 } : t === 'stingy' || t === 'alert' ? { v: 'stare', at: P } : { v: 'turn', at: P }, 'quiet'); continue; }
    if (w === 'timid' && !d.shop) { e.st = 'f'; e.anger = 25; wgfSay(e, why, w); continue; }
    if (d.shop) act(e, { v: 'stare', at: P, r: w === 'timid' ? 2 : 0 }, w);
    else if (w === 'brave' || w === 'hot' || w === 'frank') act(e, back ? { v: 'shield', at: victim } : { v: 'stare', at: P }, w);
    else if (w === 'mild') act(e, back ? { v: 'go', at: victim, r: 1 } : { v: 'stare', at: P }, w);
    else if (w === 'quiet') act(e, { v: 'away', at: P, r: 7, back: 1 }, w);
    else if (w === 'stingy') act(e, { v: 'go', at: P, r: 4 }, w);
    else if (w === 'alert') act(e, g ? { v: 'go', at: g, r: 1 } : { v: 'stare', at: P, r: 2 }, g ? w : 'timid');
    else act(e, { v: 'stare', at: P }, w);
  }
  // 路人只看不管（不報官、不記仇）；孩子往家跑
  for (const e of S.ents) {
    if (e.k !== 'npc' || skip(e) || mdist(e, P) > 9) continue;
    const d = DEF[e.def], kid = childIs(e); if ((!d.twd && !kid) || !los(e.x, e.y, P.x, P.y)) continue;
    const t = folkTemper(d);
    if (kid) wgfKid(e, d, P, 60);
    else if (t !== 'muddle') act(e, ['timid', 'quiet', 'mild'].includes(t) ? { v: 'away', at: P, r: t === 'mild' ? 5 : 7, back: t === 'quiet' } : { v: 'go', at: P, r: 4 }, '');
  }
}
{ const W0 = witnesses; witnesses = function (o) { const L = W0(o); return wgfOn() ? L.filter(e => !childIs(e)) : L; }; }
{ const L0 = lawCrime; lawCrime = function (kind, o, ws) {
  if (!wgfOn() || o.sure || !(WGF_HIT.has(kind) || WGF_THEFT.has(kind))) return L0.apply(this, arguments);
  const calm = ws.filter(w => w.st === 'n'), had = ws.filter(w => w._rep > S.t), v = o.victim || o.dead, r = L0.apply(this, arguments);
  // 普通挨打的也養傷：今天、明天待在床邊
  if (kind === 'assault' && v && !v.dead && v.k === 'npc' && !DEF[v.def].guard && !(v.hurt > day())) v.hurt = day() + 1;
  const shouter = ws.find(w => w._rep > S.t && !had.includes(w)), told = !!shouter || ws.some(w => DEF[w.def].guard);
  // law.js 讓沒喊的一律跑開；這裡照性情分，先停下來
  for (const w of calm) if (w !== shouter && w !== v && w.st === 'f') { w.st = 'n'; w.anger = 0; }
  wgWitness(ws, kind, v, shouter, told); return r;
}; }

/* ---------- 結仇的理由照罪名寫（ties.js 的掛鉤問這裡） ---------- */
Object.assign(SHL_DATA.REL_STR.why, { wg_v_assault: '你打了他', wg_v_lock: '你撬他的鎖', wg_v_tres: '你闖進他屋裡', wg_v_animal: '你打他的牲口',
  wg_assault: '看見你打人', wg_rob: '看見你搶人', wg_steal: '看見你偷東西', wg_lock: '看見你撬鎖', wg_tres: '看見你闖進民宅', wg_animal: '看見你打牲口', wg_holy: '看見你偷奉獻箱' });
function wgfWhy(kind, own) { const k = (own ? 'wg_v_' : 'wg_') + kind; return wgfOn() && SHL_DATA.REL_STR.why[k] ? k : ''; }

/* ---------- 半夜站在人家屋裡：睡著的會醒（game.js trespassCheck 每次問一輪） ---------- */
// 警覺的容易醒、糊塗的不醒，其餘照性情的「發現」係數；影行減半；一次過了好幾步的一起擲。只擲離你最近的那一個：大通鋪不會因為人多就一定被發現
let WGF_W = {};
function wgfWake(z) {
  if (!wgfOn() || S.t === WGF_W.t) return;
  const n = WGF_W.s === S && WGF_W.z === z && S.t > WGF_W.t ? Math.min(30, (S.t - WGF_W.t) / 2) : 1; WGF_W = { s: S, z, t: S.t };
  let e = null, bd = 5;
  for (const o of S.ents) {
    if (o.dead || o.k !== 'npc' || o.st !== 's' || o.ko > S.t || o.follow || ZN[K(o.x, o.y)] !== z || DEF[o.def].fence || temperKey(DEF[o.def]) === 'muddle') continue;
    const q = mdist(o, P); if (q < bd && los(o.x, o.y, P.x, P.y)) { bd = q; e = o; }
  }
  if (e && rnd() < 1 - Math.pow(1 - WGF.WAKE * folkMul(e, 'd') * (P.shadow > 0 ? .5 : 1), n)) { e.st = 'n'; e.awake = S.t + 120; UI.emote(e, '！'); log(`${eName(e)}醒了。`, 'bad'); }
}
