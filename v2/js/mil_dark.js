'use strict';
/* V2-KA 從軍的暗面與獸潮委託：通敵（夜裡營外的接頭人）、拆箱倒賣（押軍需的騾車）、調防、營裡的人死了補位、軍令牌的討伐單、
 * 擊退獸潮的委託（灰窯鎮衙的榜）、守軍自衛、城鎮受創（瓦礫、包紮的人、貨架剩一半、客棧加倍）。謊報、刁難、期滿對帳在 mil.js、mil_bh.js、panel_mil.js。
 * 規則與數字照舊版 js/mil.js（通敵 :323-327、:484-497；拆箱 :336-365；調防 :647-658）、js/mil_data.js（TREASON、EMB、POST）、js/game.js worldTick（:2208-2245）、
 * js/data.js TIDE、WORLD（P_DEF、HURT_DAY、HURT_DAYS_G2）。藥水在獸潮期間 ×1.5 由 fest.js seasonMult 原本就有。
 * 存檔：S.mil 的 treason { d 賣情報的日 }、post { why, until }、emb（這一波獸潮前拆過幾箱）、ldef（這一波守線的守方加成）、pxd；
 *   S.ka = { hurt 受創到第幾日, crate { m, x, y, d } 撬開的箱子 }；討伐單是 S.quests 裡 town 'poxiao' 的 pxkill。
 * 測試鉤 window.KA_FORCE：live（ACT_FAST 下也打開背景的事：獸潮委託與受創、調防、接頭人、營裡的人生老病死），def／treason／emb（0／1 定死那一擲），audit 在 mil.js。
 * 物件 780（撬開的軍需箱，畫在 art_mil.js）。 */
const KA = { TREASON: { silver: 60, def: -0.3, p: 0.25, w: 80 }, EMB: { crate: [['ration', 6], ['pot_hp', 3], ['blade_short', 1]], audit: 0.6, lost: 0.35, jun: -0.1, cap: -0.2, stall: 0.7 },
  POST_DAYS: 3, BANDIT_B: 60, HURT_DAY: SHL_DATA.WORLD.HURT_DAY || { p: -2, o: -1 } };
const kaF = () => window.KA_FORCE || {};
const kaLive = () => !window.ACT_FAST || !!kaF().live;   // 測試裡（ACT_FAST）背景的事不自己冒出來
const kaHit = (k, p) => (kaF()[k] !== undefined ? !!kaF()[k] : rnd() < p);
const kaS = () => S.ka || (S.ka = { hurt: 0, crate: null });
Object.assign(CHARGE, { mil_treason: { wang: KA.TREASON.w, felony: true } }); CHARGE_N.mil_treason = '通敵';
Object.assign(DEED, { mil_treason: { cls: 'evil', base: 50 }, embezzle: { cls: 'evil', base: 8 },
  hold_tide: { cls: 'good_mid', base: 3 } });   // 擊退獸潮是舊版的重善；第二版 lawDeed 不算 heavy，照 renlu.js 的前例改成中善
Object.assign(DEED_N, { mil_treason: '通敵', embezzle: '倒賣軍需', hold_tide: '守住獸潮' });
MARKS.jemb = { n: '軍需', by: ['px_quarter', 'dy_smith'], c: 'mil_emb' };   // 拆箱拆出來的：破曉軍需帳、渡陰關軍械坊認得封記

/* ---------- 營裡的人：教頭、軍需官、醫官、傳令兵也是職位（舊版 seat_px_*），死了、走了照人事規則補 ---------- */
const KA_CAMP = ['np_huo', 'np_suanpan', 'np_wen', 'np_xiaoman'];
for (const id of KA_CAMP) if (DEF[id] && !SEAT[id]) seatAdd(DEF[id], 'duyin');
// 測試裡營裡的人不自己生老病死（別的測試要用他們）
{ const nd0 = npcDawn; npcDawn = function (town) {
  const off = !kaLive(); if (off) for (const id of KA_CAMP) SEAT[id].kid = true;
  try { return nd0(town); } finally { if (off) for (const id of KA_CAMP) SEAT[id].kid = false; }
}; }
{ const L0 = seatLeave; seatLeave = function (id, why, cause) {
  const was = KA_CAMP.includes(id) && S.npc.seats[id].p, n = DEF[id].n, role = NPC_BASE[id].role; L0(id, why, cause); if (!was) return;
  const how = why === 'death' ? (cause === 'player' ? '死在你手上' : cause === 'world' ? '死了' : '病故了') : why === 'migrate' ? '調走了' : '換下來了';
  log(`破曉營的${role}${n}${how}。${S.npc.seats[id].p ? '' : '位子空著，等上頭派人來。'}`, why === 'death' ? 'bad' : 'sys');
  if (mapId() === 'guandao') facBanner(`破曉營・${role}${why === 'death' ? '出缺' : '換人'}`);
}; }
{ const F0 = seatFill; seatFill = function (id) {
  F0(id); if (!KA_CAMP.includes(id)) return;
  log(`破曉營新來了一位${NPC_BASE[id].role}：${DEF[id].n}。`, 'sys');
  const e = seatEnt(id); if (e && mapId() === 'guandao') { say(e, `「我是新來的${NPC_BASE[id].role}，${DEF[id].n}。往後有事找我。」`); UI.emote(e, '！'); }
}; }

/* ---------- 每個軍日（mil.js milNewDay 叫）：調防、討伐單過期 ---------- */
const KA_POSTS = { tide: ['guandao', 44, 44, '渡陰關關前'], redmist: ['nanhuang', 68, 35, '南荒撿骨師營地'], typhoon: ['wild', 86, 58, '野徑岔口'], bandit: ['guandao', 80, 46, '官道驛站'] };
const KA_POST_WHY = { tide: '獸潮將至', redmist: '紅霧來襲', typhoon: '颶風過後', bandit: '匪勢猖獗' };
const kaPostOn = () => { const X = S && S.mil; return !!(X && X.post && milIn() && X.post.until >= mDay()); };
const kaPostAt = () => KA_POSTS[S.mil.post.why];
function kaPostCheck(d) {
  const X = milS();
  if (X.post && X.post.until < d) { X.post = null; if (milIn()) log('調防三日滿了，回原來的地方點卯。', 'sys'); }
  kaPxExpire();
  if (!milIn() || X.post || !kaLive()) return;
  // 舊版 postCheck：獸潮前一天（只調破曉）、匪勢 ≥ 60；紅霧來襲、颶風過後（舊版聽天候事件）
  const w = S.tide, ev = SHL_TIME.wxEventAt(S.t);
  const why = milF() === 'dawn' && w && !w.end && w.next === d + 1 ? 'tide' : typeof mistPhase === 'function' && mistPhase() === 'strike' ? 'redmist'
    : ev && ev.kind === 'typhoon' && ev.phase === 'after' ? 'typhoon' : twS().reg.B >= KA.BANDIT_B ? 'bandit' : '';
  if (why) kaPostStart(why, d);
}
function kaPostStart(why, d) {
  const X = milS(), A = KA_POSTS[why]; X.post = { why, until: (d || mDay()) + KA.POST_DAYS - 1 };
  log(`${KA_POST_WHY[why]}，${armyName()}把你調到${A[3]}${KA.POST_DAYS} 日（到第 ${X.post.until} 日）：當值那天 06:00–08:00 改到那裡點卯。`, 'bad');
  facBanner(`調防・${A[3]}・${KA.POST_DAYS} 日`); UI.refresh();
}
// 帶隊的伍長站在調防處；地上畫一個腳印的空位
DEF.ka_po = { id: 'ka_po', n: NPC_GEN.nameOf('ka_po', 'soldier', 'm'), role: '調防的伍長', job: 'soldier', temper: 'alert', lvl: 9, per: 6, map: 'guandao', brave: 1,
  look: { head: 'helmet', hair: '#333', body: 'armor', cloth: MIL_RED, skin: 1 }, pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['「調來的弟兄，當值那天 06:00 到 08:00 在這裡點卯。」', '「三天，熬過去就回去了。」'] };
AFF_GIFT.ka_po = GIFT_JOB.soldier;
function kaPostRoll() {
  const X = milS(), md = mDay(), po = S.ents.find(e => e.def === 'ka_po');
  if (po) { say(po, '「點卯！」'); setTimeout(() => say(po, `「${P.name}！」`), window.ACT_FAST ? 0 : 700); }
  actRing(30, '點卯（調防）', () => {
    say(P, '「到！」'); passTime(30, { safe: 1 }); if (S.over) return;
    X.roll[md] = 1; X.circ = 0; log(`在${kaPostAt()[3]}點了卯。${X.turned[md] ? '' : '今天還要交一件軍令。'}`, 'good'); UI.refresh();
  });
}

/* ---------- 通敵：夜裡（20:00–04:00）營東的荒地上有個人提著燈等破曉的兵；把防線情報賣給他 ---------- */
const KA_SPY = [95, 24];
DEF.ka_spy = { id: 'ka_spy', n: NPC_GEN.nameOf('ka_spy', 'drifter', 'm'), role: '提燈的人', job: 'drifter', temper: 'quiet', lvl: 7, per: 7, map: 'guandao',
  look: { head: 'hood', hair: '#222', skin: 2, body: 'robe', cloth: '#2e2a30', pants: '#222' }, pos: KA_SPY.slice(), sched: [[0, ...KA_SPY, 0]], lines: ['「……」', '「別站在燈底下。」'] };
AFF_GIFT.ka_spy = GIFT_JOB.drifter;
const kaNight = () => { const h = hour(); return h >= 20 || h < 4; };
const kaSpyWant = () => kaLive() && dawnIn() && !milS().treason && kaNight() && milS().awol === null;
function kaSell(e) {
  const X = milS();
  actRing(30, '畫防線圖', () => {
    passTime(30, { safe: 1 }); if (S.over) return;
    P.gold += KA.TREASON.silver; X.treason = { d: day() }; lawDeed('mil_treason', false);
    say(e, '「畫得好。下回獸潮，看你們破曉守不守得住。」'); e._go = 1;
    UI.float(P.x, P.y, `+${KA.TREASON.silver} 兩`, '#ffe27a');
    log(`你蹲在燈底下，用樹枝在土上畫出拒馬怎麼擺、哪段木柵爛了。他數給你 ${KA.TREASON.silver} 兩，把土抹平。`, 'crime'); UI.refresh();
  }, { crime: 1 });
}
// 事發（獸潮過後 25%）：軍規通緝、直接死罪檔；軍法司貼出海捕文書
function kaTreasonCaught() {
  const s = lawSt(); addW('mil_treason'); s.felony = true; if ((P.wanted || 0) < 4) { P.wanted = 4; s.tierT = S.t; }
  log('獸潮過後，軍法司查出防線圖是從營裡流出去的——你通敵的事敗露了：死罪。', 'bad'); facBanner('通敵事發・死罪'); edgeFlash('rgba(200,20,20,.6)'); UI.stopAuto();
  if (!PANEL && !ACT && !S.combat) openPanel({ render() {
    return { title: '海捕文書<small>破曉軍團・軍法司</small>', body: `<div style="display:flex;gap:16px;align-items:flex-start"><img src="${faceURL(PLOOK)}" alt="" style="width:96px;height:96px;image-rendering:pixelated;border:2px solid #7a3a2a;background:#e8dcc0">
<div><p class="note" style="font-size:15px;line-height:1.7">查${esc(armyName())}${esc(milRankName())}<b>${esc(P.name)}</b>，私通斷路幫，賣我拒馬木柵之虛實，致獸潮破線。<br>著各營、各關卡見即拿下，就地正法。</p>
<p class="note bad">通緝：${esc(LAWS.tier[P.wanted])}（死罪）。差役、守關兵見到你會直接動手。</p></div></div>` };
  } });
}

/* ---------- 拆箱倒賣：押軍需時，在野外（營外、關外）撞騾車拆箱 ---------- */
function kaCartCan(e) {
  const o = S.mil && S.mil.ord;
  return !!(o && o.op === 'convoy' && !o.opened && mapId() === 'guandao' && !inTown(e.x, e.y) && !inCamp(e.x, e.y) && !S.ents.some(x => x.k === 'mon' && !x.dead && x.aw && mdist(x, e) <= 7));
}
function kaCartHead(e) {
  if (!kaCartCan(e)) return false;
  headOpen({ kind: 'ent', e, line: '（騾子打了個響鼻。車上三個木箱，封條上蓋著破曉的火漆。）',
    rows() { return [[{ act: 'ka_unpack', label: '拆箱', extra: '半小時・箱裡的貨帶軍記・這趟交不了差', cls: 'crime' }]]; },
    on: { ka_unpack() { kaUnpack(e); } } });
  return true;
}
function kaUnpack(e) {
  const X = milS(), o = X.ord, x = e.x, y = e.y;
  actRing(30, '撬箱', () => {
    passTime(30, { safe: 1 }); if (S.over || !X.ord || X.ord !== o) return;
    for (const [id, n] of KA.EMB.crate) addItem(id, n, 'jemb');
    o.opened = 1; X.emb++; kaS().crate = { m: 'guandao', x, y, d: day() };
    cartGone(); milMapSync();
    log(`你撬開封條，把${KA.EMB.crate.map(([id, n]) => `${ITEMS[id].n} ×${n}`).join('、')}塞進行囊，空箱扔在路邊，騾子趕進了野地。每件都烙著破曉的軍記。`, 'crime');
    log('拆了箱，這趟軍需交不了差：繳回或拖過期限，軍需官會查帳（六成）；回軍令牌「報遭劫」查得鬆些（三成五），但算一次謊報。', 'bad');
    UI.refresh();
  }, { crime: 1 });
}
// 查帳：lost＝回營報遭劫（35%，記一次謊報）；否則到期或繳回（60%）
function kaEmbAudit(lost) {
  const p = lost ? KA.EMB.lost : KA.EMB.audit;
  if (kaHit('emb', p)) return kaEmbCaught(0);
  const q = S.ents.find(e => e.def === 'np_suanpan' && !e.dead); if (q && mapId() === 'guandao') say(q, lost ? '「遭劫？……算你倒楣。」' : '「這筆帳……先記著。」');
  log(lost ? `${DEF.np_suanpan.n}翻了翻帳，在單子上記了「遭劫」兩個字。` : '軍需官沒把那幾箱軍需的下落對出來。', 'sys');
}
// 查出（或記號物被認出）：軍規通緝 +50（認出的那次由盤查或店家加）、中惡、降一階
function kaEmbCaught(seen) {
  const X = milS();
  if (!seen) addW('mil_emb'); lawDeed('embezzle', true);
  let rk = ''; if (dawnIn() && X.rank > 1) { X.rank--; rk = `降為${MIL.RANKS[X.rank]}。`; }
  const q = S.ents.find(e => e.def === 'np_suanpan' && !e.dead); if (q && mapId() === 'guandao') { say(q, '「箱子呢？——來人！」'); markOn(q, 'warn', 4000); }
  log(`倒賣軍需的事查出來了：破曉記你一筆，掛上通緝。${rk}`, 'bad'); facBanner('倒賣軍需・查出'); edgeFlash('rgba(200,40,30,.5)'); UI.refresh();
}
function kaReportLost() {
  const X = milS(), o = X.ord; if (!o || !o.opened) return;
  X.lies++; milLed('押軍需・報遭劫', 'lie'); X.ord = null; cartGone(); milMapSync();
  log('你回軍令牌報：騾車在路上被劫了。', 'crime'); kaEmbAudit(1); UI.refresh();
}
// 斷路幫（岔口黑攤）只收拆出來的軍糧、兵器 ×0.70；鬼市的暗買主照記號物收（stall.js darkBuys 原有）
{ const sb0 = stallBuys; stallBuys = function (it, sh) { if (it.st === 'jemb' && !SHOPS[sh].ped && !SHOPS[sh].dark && (it.id === 'ration' || SHL_DATA.BASES[it.id])) return KA.EMB.stall; return sb0(it, sh); }; }
// 記號物被認出：軍需帳、軍械坊不收（trade.js 照持贓追溯倒賣軍需）；盤查沒收時也算
{ const s0 = sell; sell = function (e, idx, n) { const it = P.inv[idx], hit = it && it.st === 'jemb' && MARKS.jemb.by.includes(shopOf(e)); const r = s0(e, idx, n); if (hit) kaEmbCaught(1); return r; }; }
{ const c0 = confiscate; confiscate = function () { const had = P.inv.some(i => i.st === 'jemb'); c0(); if (had) { log('差役翻出烙著破曉軍記的軍需。', 'bad'); kaEmbCaught(1); } }; }

/* ---------- 軍令牌的討伐單（舊版 QUEST_GEN.kinds.poxiao：每天補到三張，只有討伐） ---------- */
const kaPx = () => S.quests.filter(q => q.town === 'poxiao');
function kaPxExpire() {
  const d = day(); if (!S.quests) return;
  S.quests = S.quests.filter(q => {
    if (q.town !== 'poxiao') return true;
    if (q.status === 'claimed') return false;
    if (q.due < d && q.status !== 'done') { if (q.status === 'active') log(`討伐單「${q.title}」過了期限，作廢了。`, 'bad'); return false; }
    return true;
  });
}
function kaPxGen() {
  kaPxExpire(); const d = day(), pool = qPool().kill; let n = kaPx().filter(q => q.status === 'open').length, g = 0;
  while (n < QG.perTown && g++ < 16) {
    const [enemy, cnt, reward] = pick(pool); if (kaPx().some(q => q.enemy === enemy && q.need === cnt)) continue;
    S.quests.push({ id: 'px' + (++S.uid), town: 'poxiao', kind: 'pxkill', g: '討', enemy, need: cnt, title: '討伐' + qFoeName(enemy) + ' ×' + cnt, reward, due: d + QG.kill.days, fixed: false, prog: 0, status: 'open', where: QG.where[enemy] || '荒野', fm: 1 });
    n++;
  }
}
function kaPxTake(id) { const q = kaPx().find(x => x.id === id); if (!q || q.status !== 'open') return; q.status = 'active'; q.taken = day(); log(`領了討伐單：${q.title}（第 ${q.due} 日前）。`, 'good'); UI.refresh(); }
function kaPxClaim(id) {
  const q = kaPx().find(x => x.id === id); if (!q || q.status !== 'done') return;
  const r = questReward(q); q.status = 'claimed'; P.gold += r; S.stats.bounties = (S.stats.bounties || 0) + 1; gainProf('yi', 4);
  log(`交了討伐單「${q.title}」，傳令兵數給你 ${r} 兩。`, 'good'); facRep('dawn', 2, '交了討伐單'); UI.refresh();
}
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon' || !S.quests) return;
  for (const q of S.quests) {
    if (q.kind !== 'pxkill' || q.status !== 'active' || q.enemy !== (FOE[e.mon].base || e.mon)) continue;
    q.prog = Math.min(q.need, q.prog + 1);
    if (q.prog >= q.need) { q.status = 'done'; log(`討伐單「${q.title}」辦完了，回破曉營的軍令牌交。`, 'good'); }
  }
});

/* ---------- 擊退獸潮的委託、守軍自衛、城鎮受創（舊版 worldTick；第二版的獸潮只撲灰窯鎮） ---------- */
const kaHurt = (d) => kaS().hurt >= (d === undefined ? day() : d);
const kaTideCard = () => (S.quests || []).find(q => q.kind === 'tide');
{ const T0 = tideDawn; tideDawn = function (d, say) {
  const w0 = S.tide ? Object.assign({}, S.tide) : null; T0(d, say);
  if (!kaLive()) return; const w = S.tide;
  if (w0 && w0.end && !w.end) kaTideEnd(w0, d);
  if (w.end && !(w0 && w0.end)) kaTideStart(w);
}; }
function kaTideStart(w) {
  const T = SHL_DATA.TIDE;
  S.quests = S.quests.filter(q => q.kind !== 'tide');
  S.quests.push({ id: 'tide' + w.start, town: 'huiyao', kind: 'tide', g: '潮', enemy: 'wolf', title: '擊退獸潮', need: T.need, reward: T.reward, due: w.end, fixed: false, prog: 0, status: 'active', taken: day(), fm: 1, where: '灰窯原・期間打倒任何野獸' });
  questMark(); log(`鎮衙門口的榜上貼出一張紅紙：「擊退獸潮」——期間在灰窯原打倒 ${T.need} 頭野獸，賞 ${T.reward} 兩。`, 'bad');
}
// 委託榜把不認得的 kind 標成「收購」：獸潮那張改標「獸潮」
{ const b0 = boardPanel; boardPanel = function () { b0(); const P0 = PANEL, r0 = P0 && P0.render; if (!r0) return;
  P0.render = function () { const r = r0.call(this), c = this.cur && this.cur(); if (c && c.kind === 'tide' && r && r.body) r.body = r.body.replace('<small>收購', '<small>獸潮'); return r; }; renderPanel(); }; }
// 打倒野獸：fac.js 先數（打滿 4 頭當場由鎮衙發 50 兩、破曉 +5），這裡把榜上那張的進度跟上
KILL_HOOKS.push((e) => {
  const q = kaTideCard(); if (!q || q.status !== 'active' || e.k !== 'mon' || !FOE[e.mon] || !FOE[e.mon].beast || !onWild() || !tideOn()) return;
  const X = facX(); q.prog = Math.min(q.need, X.tide.s === S.tide.start ? X.tide.n : 0);
  if (q.prog >= q.need) { q.status = 'claimed'; q.paid = 1; }
});
function kaTideEnd(w0, d) {
  const X = milS(), W = twS(), t = W.huiyao, fx = facX(), kills = fx.tide.s === w0.start ? fx.tide.n : 0;
  S.quests = S.quests.filter(q => q.kind !== 'tide'); questMark();
  const tr = !!(X.treason && X.treason.d <= w0.end);
  let held = kills >= SHL_DATA.TIDE.need;
  if (!held) {   // 沒殺滿：守軍自衛（P_DEF[駐軍]＋守線加成＋通敵 −0.3＋拆箱流到斷路幫 −0.1／箱，最多 −0.2）
    const p = Math.min(0.95, SHL_DATA.WORLD.P_DEF[clamp(t.Geff, 0, 3)] + (X.lineFor === w0.start ? X.ldef : 0) + (tr ? KA.TREASON.def : 0) + Math.max(KA.EMB.cap, KA.EMB.jun * X.emb));
    held = kaF().def !== undefined ? !!kaF().def : wr('ka-tide', d, 0) < p;
    if (held) { W.repel = d - 1; log('守軍擋下了獸潮。', 'good'); twNews('huiyao', '守軍擋下了這一波獸潮。'); }
    else {
      const n = t.Geff >= 2 ? SHL_DATA.WORLD.HURT_DAYS_G2 : SHL_DATA.TIDE.hurtDays; kaS().hurt = d + n - 1; kaHalve();
      log(`獸潮沖進了灰窯鎮。城鎮受創 ${n} 天：貨架剩一半、客棧漲價。`, 'bad'); twNews('huiyao', '獸潮沖進了鎮子，南門一帶砸得稀爛。');
      if (onWild()) { facBanner('獸潮破城・灰窯鎮受創'); edgeFlash('rgba(160,60,30,.5)'); }
    }
  }
  if (held && kills > 0) lawDeed('hold_tide', true);   // 擋下了、你期間有出力：重善（第二版算中善）
  X.emb = 0; X.ldef = 0;
  if (tr) { X.treason = null; if (kaHit('treason', KA.TREASON.p)) kaTreasonCaught(); }
}
// 受創：灰窯鎮的店貨架只留一半（舊版 restockShops 留雙數那幾列）、客棧加倍（舊版 innCost ×2）、城況每天 −2／−1
const kaHyShop = (id) => (SHL_DATA.BUILDINGS[id] || {}).place === 'huiyao' && !SHOPS[id].fence;
function kaHalve() { for (const id in S.shops) if (kaHyShop(id)) S.shops[id] = S.shops[id].filter((r, i) => i % 2 === 0); }
{ const r0 = restock; restock = function () { r0(); if (kaHurt()) kaHalve(); }; }
{ const l0 = lodgeCost; lodgeCost = function (n) { const c = l0(n); return kaHurt() && townHere() && townHere().id === 'huiyao' ? c * 2 : c; }; }
{ const t0 = twTick; twTick = function (d) {
  t0(d); if (!kaHurt(d)) return; const t = twS().huiyao;
  t.P = r2(clamp(t.P + KA.HURT_DAY.p, TWD.P_MIN, TWD.P_CAP)); t.O = r2(clamp(t.O + KA.HURT_DAY.o, 0, 100)); twNews('huiyao', '獸潮過後滿地瓦礫，街上的人都包著傷。');
}; }
// 街上包紮的人：灰窯鎮的居民每三個有一個頭上纏布、手吊著；說起那一晚
const kaBand = (e) => kaHurt() && onWild() && e.k === 'npc' && !e.dead && SEAT[e.def] && SEAT[e.def].town === 'huiyao' && !DEF[e.def].guard && (h2(e.def.length, e.def.charCodeAt(3) || 0, 780) * 3 | 0) === 0;
const KA_HURT_SAY = ['「那晚狼從南門撲進來，咬了我一口。」', '「鋪子砸爛了一半，貨架都空了。」', '「客棧趁機漲價，一晚要兩倍，還有沒有天理。」', '「兵都去哪了？等他們來，街都拆完了。」'];
{ const tl0 = talkLine; talkLine = function (e) { return kaBand(e) && rnd() < .7 ? pick(KA_HURT_SAY) : tl0(e); }; }
{ const am0 = actMarks; actMarks = function (e, sx, dy, now) {
  if (kaBand(e)) { R(vg, '#e8e4d8', sx + 4, dy + 3, 8, 2); R(vg, '#b5382c', sx + 9, dy + 3, 2, 1); R(vg, '#e8e4d8', sx + (e.fx > 0 ? 11 : 2), dy + 9, 3, 4); }   // 頭上纏的布、血點、吊著的手
  return am0(e, sx, dy, now);
}; }

/* ---------- 每一步：接頭人、調防的伍長；走到格子上：調防的點卯 ---------- */
function kaTick() {
  if (!S || S.over || !S.mil) return;
  const m = mapId(), spy = S.ents.find(e => e.def === 'ka_spy'), po = S.ents.find(e => e.def === 'ka_po');
  if (m === 'guandao') {
    if (kaSpyWant() && !spy) { const e = mkNpc(DEF.ka_spy); placeNear(e, KA_SPY[0], KA_SPY[1]); e.fx = -1; S.ents.push(e); }
    else if (spy && !spy._go && !kaSpyWant() && !(HEAD && HEAD.e === spy)) spy._go = 1;
  } else if (spy) S.ents.splice(S.ents.indexOf(spy), 1);
  const pa = kaPostOn() && kaPostAt();
  if (pa && pa[0] === m && !po) { const e = mkNpc(Object.assign({}, DEF.ka_po, milF() === 'wl' ? { look: BH_LOOK(1), role: '調防的白虎伍長' } : {}, { map: m })); placeNear(e, pa[1] + 1, pa[2] - 1); e.fx = -1; S.ents.push(e); }
  else if (po && (!pa || pa[0] !== m)) S.ents.splice(S.ents.indexOf(po), 1);
}
{ const tp0 = tickPlayer; tickPlayer = function (o) { tp0(o); kaTick(); }; }
{ const nt0 = npcTurn; npcTurn = function (e) {
  if (e.def === 'ka_spy') { if (e._go) { if (mdist(e, P) > 9 || (e._gt = (e._gt || 0) + 1) > 30) S.ents.splice(S.ents.indexOf(e), 1); else stepTo(e, e.x + 4, e.y); } return; }   // 往東走進黑裡
  if (e.def === 'ka_po') return;
  return nt0(e);
}; }
function kaStepped() {
  if (!S || S.over || S.arrest || ACT || PANEL || !kaPostOn()) return;
  const X = milS(), md = mDay(), pa = kaPostAt();
  if (mapId() === pa[0] && P.x === pa[1] && P.y === pa[2] && isDuty(md) && rollOpen() && !X.roll[md] && X.awol === null) kaPostRoll();
}
{ const ms0 = mapStepped; mapStepped = function () { ms0(); kaStepped(); }; }
{ const w0 = waitTurn; waitTurn = function () { w0(); kaStepped(); }; }

/* ---------- 頭上的按鈕：接頭人「賣防線情報」 ---------- */
Object.assign(HB, { ka_sell: ['ui_coin', '賣防線情報'], ka_unpack: ['bag', '拆箱'] });
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  if (e.def !== 'ka_spy' || sub) return to0(e, sub, atk);
  return [{ act: 'ka_sell', label: '賣防線情報', extra: `${KA.TREASON.silver} 兩・重惡・下一波獸潮守方 −30%・事後 25% 查出：死罪`, cls: 'crime' }].concat(to0(e, sub, atk).filter(o => o.act === 'talk'));
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  if (e.def !== 'ka_spy') return ip0(e, line);
  ip0(e, line || (kaSpyWant() ? '「破曉的？營裡的拒馬怎麼擺、哪段木柵爛了，畫給我看。六十兩，現銀。」' : '「……走開。」'));
  if (HEAD && HEAD.e === e && HEAD.on) HEAD.on.ka_sell = function () { if (kaSpyWant()) kaSell(e); };
}; }

/* ---------- 地圖上的臨時擺設（每格寫回；照 stir.js 的做法）：受創的瓦礫、調防的腳印空位、撬開的軍需箱；接頭人的燈 ---------- */
const KA_RUBBLE = [[81, 42], [86, 41], [84, 37], [79, 29], [91, 30], [70, 41], [100, 41], [88, 24]];
let KA_KS = [], KA_KEY = '';
function kaWant() {
  const out = [], m = CUR_MAP, c = S.ka && S.ka.crate;
  if (m === 'wild' && S.ka && kaHurt()) KA_RUBBLE.forEach(([x, y], i) => out.push([x, y, O.RUBBLE, i % 3]));
  if (S.mil && kaPostOn()) { const a = kaPostAt(); if (a[0] === m) out.push([a[1], a[2], O.FOOT]); }
  if (c && c.m === m && day() - c.d <= 1) out.push([c.x, c.y, O.KA_CRATE]);
  return out;
}
{ const SY0 = stirSync; stirSync = function () {
  SY0(); if (!S) return;
  const want = kaWant(), key = CUR_MAP + want.map(w => w.join(',')).join(';');
  if (key !== KA_KEY || !KA_KS.every(([k, o]) => OB[k] === o)) {
    for (let i = KA_KS.length - 1; i >= 0; i--) { const [k, o, o0, v0] = KA_KS[i]; if (OB[k] === o) { OB[k] = o0; if (v0 === undefined) delete OVAR[k]; else OVAR[k] = v0; } }
    KA_KS = []; KA_KEY = key;
    for (const [x, y, o, v] of want) { const k = K(x, y); if (OB[k] || !passable(x, y)) continue; KA_KS.push([k, o, OB[k], OVAR[k]]); OB[k] = o; if (v !== undefined) OVAR[k] = v; }
  }
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].ka) LIGHTS.splice(i, 1);
  const spy = S.ents.find(e => e.def === 'ka_spy' && !e.dead); if (spy) LIGHTS.push({ x: spy.x, y: spy.y, r: 1.6, o: 0, ka: 1 });
}; }

/* ---------- 說明：「軍中的暗路」 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['軍中的暗路', kv([
    ['謊報軍功', '守線沒拿到上評、或守稅卡交班時，可以報成上評：聲望照上評、不給賞銀。每謊報一次，期滿對帳被查出 +20%'],
    ['期滿對帳', '一期滿了，帳房把這一期的帳一筆一筆翻（回營找百夫長、關樓找守關老卒看）。剋扣每次 +15%、謊報每次 +20%，各自最多 60%；查出降一階、罰餉一旬，剋扣的吐出兩倍'],
    ['刁難多收', '守稅卡時頭上另一排「刁難多收」：多收貨值三成五。欺負難民是輕惡，刁難難民、行商讓渡陰關繁榮 −0.3；被刁難過的那種人之後見到你沒好臉色'],
    ['通敵', `破曉兵卒以上，夜裡（20–04 時）營東荒地上有個提燈的人。賣防線情報 ${KA.TREASON.silver} 兩、重惡；下一波獸潮守方判定 −30%，獸潮過後 25% 查出：死罪通緝`],
    ['拆箱倒賣', '押軍需時在營外、關外撞騾車「拆箱」（半小時）：軍糧、金創藥、短刃，件件帶軍記。斷路幫的黑攤收軍糧兵器七成、鬼市照記號物收；軍需帳、軍械坊認得封記。拆了交不了差：繳回或過期查帳 60%，回營「報遭劫」35%（算一次謊報）；查出通緝、中惡、降一階'],
    ['調防', '獸潮前一天、紅霧來襲、颶風過後、匪勢 60 以上：調到關前、南荒撿骨師營地、野徑岔口或官道驛站三日，當值改在那裡站上腳印點卯'],
    ['營裡的人', '教頭、軍需官、醫官、傳令兵也會老病、調走、死；位子空著那幾天找不到人，過幾天上頭派新人來（世間誌記得）'],
    ['討伐單', `破曉營軍令牌每天補到 ${QG.perTown} 張討伐單，揭下、打完回軍令牌交，破曉聲望 +2`],
    ['獸潮的委託', '獸潮一來，灰窯鎮衙的榜貼出「擊退獸潮」：期間在灰窯原打倒 4 頭野獸，鎮衙賞 50 兩、破曉 +5。沒打滿就看守軍：擋不住城鎮受創 1–2 天（瓦礫、包紮的人、貨架剩一半、客棧加倍）。獸潮期間藥水貴五成']])]);
  return p;
}; }
HELP_CAT['軍中的暗路'] = 4;
