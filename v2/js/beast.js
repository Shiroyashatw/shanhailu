'use strict';
/* V2-L 野獸：窩與每日補充、遊走與察覺、追與放棄、伏擊、剝皮與掉落（有皮肉的在 skin.js 剝）、獸跡追蹤。
 * 數量照舊版 WILDS／EXPLORE 的獸跡點每日上限加季節（season_data.js YIELD.track、TRACK），
 * 掉落照舊版 game.js victory、killEnemy，追蹤照 track，察覺距離的天候與黑夜係數照 SHL_TIME.stealthMult（D.TIME.STEALTH）。 */


// 窩：src＝舊版獸跡點（[地點, 點代號]），x、y 窩，tr 獸跡物件，shed 破棚（寬兩格），rad 遊走半徑
let LAIRS = [
  { src: ['kugu', 't1'], x: 5, y: 73, tr: [6, 72], rad: 4 },     // 枯骨獸徑・狼群
  { src: ['kugu', 't2'], x: 17, y: 65, tr: [18, 64], rad: 4 },   // 枯骨獸徑・山豬
  { src: ['kugu', 't3'], x: 16, y: 75, tr: [17, 74], rad: 4 },   // 枯骨獸徑・落單的狼
  { src: ['kugu', 'x1'], x: 27, y: 68, tr: [28, 67], rad: 4 },   // 枯骨獸徑・鹿徑（舊版探查才出現；第二版沒有探查，直接放）
  { src: ['qingwu', 't1'], x: 8, y: 47, tr: [9, 46], rad: 4 },   // 青霧藥林・狼
  { src: ['chakou', 't1'], x: 75, y: 65, shed: [76, 64], rad: 1, night: 1 } // 逃兵，守在破棚邊；只在黃昏到天亮出沒。V2-RE 從岔口（87,58，離南門 14 格）挪到往廢礦的路邊，鎮門外 15 格是巡邏的安全帶（safe.js）
].map(lairOf);
// 窩的野獸、上限、名稱讀舊版的獸跡點（每張戶外圖的 lairs 都過這一手）
function lairOf(l) {
  const [loc, id] = l.src, p = SHL_DATA.WILDS[loc].points.find(q => q.id === id) || SHL_DATA.EXPLORE[loc].find(x => x.point && x.point.id === id).point;
  return Object.assign(l, { m: p.enemy, max: p.max, label: p.label });
}
const SEE = 6, HEAR = 2, LEASH = 14, LOST = 20, SHAN_FLEE = 0.92;   // 白天看得到幾格、貼多近一定聽到、離窩幾格就放棄、看不到幾分鐘就放棄
const THREAT = {
  deserter: ['把身上的東西都留下！', '別過來……我什麼都做得出來！', '餓了三天了，算你倒楣。'],
  bandit: ['站住！把銀子交出來！', '識相的，留下買路錢。']
};

/* ---------- 產生與每日補充 ---------- */
// 夜裡出沒的窩（逃兵）：白天沒有。舊版逃兵是獸跡點、玩家自己選才打；第二版牠會追人，白天在岔口採藥的新手躲不掉
const nightOut = () => ['dusk', 'night'].includes(SHL_TIME.phaseOf(S.t));
function lairCap(l) {
  if (l.night && !nightOut()) return 0;
  if (l.fix) return l.max;   // 守著地方的（祭窟巫祝，mist.js）：不看季節
  const s = SHL_TIME.seasonOf(S.t), R = SHL_DATA.SEASON.REGION.default;
  const c = Math.max(0, l.max + R.YIELD.track[s] + (R.TRACK[l.m] || [0, 0, 0, 0])[s]);
  return c ? c + tideAdd(l) : 0;   // 獸潮多一隻（fest.js）
}
// 窩旁找一格放牠；hide＝玩家在附近時只放在他看不到的地方（找不到就等明天）
function lairSpot(l, hide) {
  for (let r = 0; r <= l.rad + 2; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.abs(dx) + Math.abs(dy) !== r) continue; const x = l.x + dx, y = l.y + dy;
    if (!passMon(x, y) || entAt(x, y) || (P.x === x && P.y === y) || OB[K(x, y)] === O.WIDE) continue;
    if (hide && mdist({ x, y }, P) < HIDE_R && los(x, y, P.x, P.y)) continue;
    return [x, y];
  }
  return null;
}
// 補窩時離玩家多遠、又看得到的格子不放（原本 10 格，畫面上看得到牠從黑攤旁冒出來）
const HIDE_R = 20;
function lairFill(hide, only) {
  LAIRS.forEach((l, i) => {
    if (only && !only(l)) return;
    const alive = S.ents.filter(e => !e.dead && e.lair === i), gone = l.night ? S.ents.filter(e => e.dead && !e.hid && e.lair === i).length : 0;   // 夜裡打死的到天亮前不補
    let n = lairCap(l) - alive.length - gone;
    for (const e of alive) if (n < 0 && !e.aw && !(mdist(e, P) < HIDE_R && los(e.x, e.y, P.x, P.y))) { e.dead = e.hid = 1; n++; }   // 換季少了的（冬天的山豬）、天亮的逃兵趁沒人看見時躲起來
    for (; n > 0; n--) { const p = lairSpot(l, hide); if (!p) break; const e = mkMon(l.m, p[0], p[1], 'L' + S.uid++); e.hx = l.x; e.hy = l.y; e.lair = i; S.ents.push(e); }
  });
}
function beastInit() { lairFill(false); }
function beastHour() { if (outdoors()) lairFill(true, l => l.night); if (onWild()) mistBeasts(); }   // 每小時（game.js passTime）：每張戶外圖的夜窩跟著天色出來、躲回去（灰窯原往廢礦路邊、官道廢烽台的逃兵）；mistBeasts：紅霧潮夜裡的紅霧妖（mist.js）
function beastDawn() {
  for (let i = S.ents.length - 1; i >= 0; i--) if (S.ents[i].k === 'mon' && S.ents[i].dead) S.ents.splice(i, 1);   // 屍首不留，死了的由窩補新的
  lairFill(true);
}

/* ---------- 行為 ---------- */
const seeRange = (e) => Math.round((e ? foeSee(e) : SEE) * SHL_TIME.stealthMult(S.t) / (/fog/.test(wxHere()) ? MAPS[CUR_MAP].fog || 1 : 1));   // 霧比別處濃的圖（腐骨沼 fog 1.5）：起霧時看得更近
const playerOut = () => !P._away && !S.over && !inTown(P.x, P.y);
function notices(e) { if (!playerOut()) return false; const d = mdist(e, P); return d <= HEAR || (d <= seeRange(e) && los(e.x, e.y, P.x, P.y)); }
function alertFoe(e, pack) {
  e.aw = 1; e.ret = 0; e.seen = S.t; e._path = null;
  const L = THREAT[e.mon] || THREAT[FOE[e.mon].base];
  // 沒有自己台詞的只跳「！」，不借逃兵的話
  if (FOE[e.mon].beast || !L) UI.emote(e, '!');
  else { const t = pick(L); UI.emote(e, t); log(`${eName(e)}：「${t}」`, 'npc'); }
  if (pack && e.lair !== undefined) for (const o of S.ents) if (o !== e && !o.dead && o.lair === e.lair && !o.aw) alertFoe(o, false);   // 同一群的一起過來
}
/* 打法的接點：這幾個是「直線追到貼身」的原樣，foe_ai.js 換成照打法走 */
function foeSee(e) { return SEE; }
function foeLeash(e) { return e.dun ? 99 : LEASH; }
function foeIdle(e) { return false; }
function foeBack(e) { return false; }
function foeShot(e) { return false; }
// 回到窩養好傷（舊版每場戰鬥的敵人都是滿血）
function foeHome(e) { e.hp = e.mhp; }
// 盯上你之後的一手：貼身照意圖出一手（蓄力後你走開了，重擊落空也算一手，combat.js），不然打貼著的同伴，不然走過來
function foeChase(e) {
  if (foeAct(e)) return;
  const f = S.ents.find(o => o.follow && !o.dead && mdist(o, e) === 1); if (f) { attack(e, f); return; }
  if (e.dun && isSlow(e) && (e.mv = !e.mv)) return;
  stepTo(e, P.x, P.y);
}
function monTurn(e) {
  if (e.dun) return dunMonTurn(e);   // 地城的怪（dun.js）
  const hit = e.hp < (e._hp === undefined ? e.mhp : e._hp); e._hp = e.hp;
  if (hit && !e.aw) {   // 還沒察覺就挨打：伏擊，失衡一手
    const back = e.ret, fresh = !foeChasing(); alertFoe(e, true);   // 正在回窩的不算伏擊
    if (!back && foeShot(e)) return;
    if (!back) { stagger(e); log(`${eName(e)}被打了個措手不及！`, 'good'); if (fresh) fightOpen(e, 1); return; }   // 失衡：這一手沒了，條退到 −50（combat.js）
  }
  if (e.trapW > 0) { e.trapW--; if (e.aw && !P._away) foeAct(e); return; }   // 被捕獸夾夾住：走不了，貼身的照樣咬（tools.js）
  const dh = Math.abs(e.x - e.hx) + Math.abs(e.y - e.hy), rad = e.lair !== undefined ? LAIRS[e.lair].rad : 4;
  if (e.aw) {
    if (playerOut() && mdist(e, P) <= seeRange() + (xeThick() ? XE.LEASH : 4) && los(e.x, e.y, P.x, P.y)) e.seen = S.t;
    const inFight = playerOut() && mdist(e, P) <= 1;   // 還貼著你打：不放棄（原本追過頭就「甩掉」，你一打牠又回頭，訊息一直重複）
    if (!inFight && (!playerOut() || dh > foeLeash(e) || S.t - e.seen > LOST * (hasSk('shan_flee') ? SHAN_FLEE : 1))) {   // 放棄，回窩；閃躲 25 走為上：早 8% 放棄
      e.aw = 0; e.ret = 1; e._path = null;
      if (!P._away && !S.over) { gainProf('jiao', 4); log(`你甩掉了${eName(e)}。`, 'good'); }   // 舊版：撤退成功 腳力 +4
      return;
    }
    foeChase(e); return;
  }
  if (e.ret) { if (dh <= 1) { e.ret = 0; foeHome(e); e._hp = e.hp; } else if (!foeBack(e)) stepTo(e, e.hx, e.hy); return; }
  if (notices(e) && !FOE[e.mon].prey) { const fresh = !foeChasing(); alertFoe(e, true); if (fresh) fightOpen(e, 0); return; }   // 被動的獵物看見人不撲上來，挨了打才還手（tune_foe.js FOE_PREY）
  if (dh > rad) { stepTo(e, e.hx, e.hy); return; }
  if (foeIdle(e)) return;
  if (rnd() < .3) wander(e, e.hx, e.hy, rad);
}

/* ---------- 剝皮與掉落（舊版 victory、killEnemy） ---------- */
// 有皮或肉的野獸：打死時不擲，屍體留在原地，剝皮取肉時才擲（skin.js）；沒皮沒肉的（毒蟲、沼蛭…）照舊打死就擲
const peltOf = (E) => !!(E.beast && ((E.skin || [0, 0])[1] > 0 || (E.meat || [0, 0])[1] > 0));   // 沒寫皮肉的獸（冰窟的冰蝨、子鼠群、盲鼬）當 0：原本打死就丟錯，後面的收尾全斷
const SKIN_HOOKS = [];   // 剝皮的產物擲完之後：f(e)，可以改 e.inv（大的升品級、異獸皮、獵手取內丹、手廢了剝不了皮）
// 剝皮的產物：add(id, n, q) 收下；o.sk(皮)、o.mt(肉) 加減，o.meat 肉是哪一樣（skin.js 用：刀、鮮度、手生、異獸肉）。回傳有沒有剝到東西
function beastLoot(E, add, o) {
  o = o || {};
  const S0 = E.skin || [0, 0], M0 = E.meat || [0, 0];
  let sk = ri(S0[0], S0[1]), fine = 0, mt = ri(M0[0], M0[1]);
  if (sk && perk('bo', 25) && rnd() < 0.5) sk += 1;
  if (sk && rnd() < affixSum('skin') / 100) sk += 1;   // 詞綴「剝皮收成」（affix.js）
  if (o.sk) sk = o.sk(sk);
  if (sk && perk('bo', 50) && (E.rare || rnd() < 0.5)) { fine = E.rare ? sk : 1; sk -= fine; }   // 剝皮 50：完整獸皮（異獸必出）
  if (o.mt) mt = o.mt(mt);
  add('hide', sk); add('hide_fine', fine); add(E.meatId || o.meat || 'meat', mt);   // meatId：這種獸有自己的肉（第 36 批各區的食材；沒寫就是一般的肉）
  if (E.extra) add(E.extra, 1);
  if (sk || fine) for (const d of SHL_CRAFT_DATA.SKIN_DROPS.concat(SHL_CRAFT_DATA.FORGE_SKIN)) if (rnd() < d.p) add(d.item, 1, gatherGrade(d.item, 'cai'));   // 獸膽；打造用的獸筋、獸血（品級照舊版 skinDrops 擲：看採藥熟練）
  if (perk('bo', 75) && (E.rare || rnd() < 0.15)) add('beast_core', 1);
  return !!(sk || fine || mt || E.extra);
}
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon') return;
  const E = FOE[e.mon], got = [];
  const add = (id, n, q) => { if (!n) return; q = gradeOf({ id, q }); e.inv.push(q === 'white' ? { id, n } : { id, n, q }); got.push(itemName({ id, q }) + (n > 1 ? ' ×' + n : '')); };   // 品級：基本品級（items.js）
  if (E.beast && !peltOf(E)) { if (beastLoot(E, add)) gainProf('bo', 6, E.lv); for (const f of SKIN_HOOKS) f(e); }
  if (E.drop && rnd() < E.drop[1] * (e.wdDrop ? .5 : 1)) add(E.drop[0], 1);
  P.fat = clamp(P.fat + 3, 0, 100);   // 舊版 victory：打完一場疲累 +3
  if (got.length) log(`你從${eName(e)}身上${E.beast ? '剝下' : '搜出'}了${got.join('、')}。`, 'good');
});

/* ---------- 獸跡與追蹤（舊版 track：1 小時、疲累 3、追蹤熟練 +5） ---------- */
const COMPASS = ['東', '東南', '南', '西南', '西', '西北', '北', '東北'];
function trackPrompt(x, y) {
  const i = LAIRS.findIndex(l => l.tr && l.tr[0] === x && l.tr[1] === y), l = LAIRS[i]; if (!l) return;
  const rd = trackRead(i);
  if (!countItem('trap')) { if (rd) log(rd.trim(), 'good'); return trackLair(i); }   // 只有追蹤一件事：撞上去直接追（跑條）
  const o = [['追蹤（1 小時・疲累 +3）', () => trackLair(i)]];
  if (countItem('trap')) o.push([`先在獸跡旁下捕獸夾（身上 ${countItem('trap')} 個）`, () => trapLay(P.inv.findIndex(it => it.id === 'trap'), [x, y])]);   // 舊版追蹤時先下夾子
  UI.choice(l.label, `地上有${FOE[l.m].name}的爪印和刨過的土，往四下散開。${rd}`, o.concat([['離開']]));
}
// 追蹤 25 辨痕：看一眼就知道往哪邊去、留下多久了（最近那一隻；走一步一分鐘，換算成時辰）
function trackRead(i) {
  if (!hasSk('zong_trace')) return '';
  const e = S.ents.filter(x => !x.dead && x.lair === i).sort((a, b) => mdist(a, P) - mdist(b, P))[0];
  if (!e) return '\n（辨痕：痕跡是昨天的，這一帶今天沒有牠們。）';
  const d = mdist(e, P), h = Math.max(1, Math.round(d / 60)), dir = COMPASS[(Math.round(Math.atan2(e.y - P.y, e.x - P.x) / (Math.PI / 4)) + 8) % 8];
  return `\n（辨痕：往${dir}邊去的，${d <= 8 ? '還是新的，牠就在附近' : `留下約 ${h} 小時`}。）`;
}
function trackLair(i, go) {
  if (!go) return actRing(60, '追蹤', () => trackLair(i, 1));
  const l = LAIRS[i], E = FOE[l.m];
  passTime(60, {}); if (S.over) return;   // 半路有東西靠近也照樣說出看到的痕跡
  P.fat = clamp(P.fat + 3, 0, 100); gainProf('zong', 5, E.lv);
  const es = S.ents.filter(e => !e.dead && e.lair === i).sort((a, b) => mdist(a, P) - mdist(b, P));
  if (!es.length) { log(`你循著${l.label}追了一陣，痕跡斷了。這一帶今天沒有${E.name}。`); return UI.refresh(); }
  const e = es[0], d = mdist(e, P), dir = COMPASS[(Math.round(Math.atan2(e.y - P.y, e.x - P.x) / (Math.PI / 4)) + 8) % 8];
  S.trk = { lair: i, until: S.t + 180 };
  log(`你循著${l.label}追蹤：${E.name}${es.length > 1 ? `（${es.length} 隻）` : ''}${d <= 2 ? '就在附近' : `在${dir}邊，大約 ${d} 步遠`}。小地圖上標出了牠們的位置。`, 'good');
  UI.refresh();
}
// 小地圖：追蹤中的那一窩標大點，其餘敵人走近（8 格內）才看得到。回傳 [顏色, 大小] 或 null
function miniMon(e) {
  if (S.trk && S.trk.until > S.t && e.lair === S.trk.lair) return ['#ffb02e', 3];
  return mdist(e, P) <= 8 ? ['#ff5a4a', 1] : null;
}
