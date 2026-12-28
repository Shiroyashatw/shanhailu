'use strict';
/* V2-4C 多種坐騎與捕捉。介面寫在 docs/specs/batch44/api_4C.md。
 * 種類 ZQ_KIND：馬、驢、騾（驛站買）、野馬、旄牛、精精、鹿蜀、駁、騶吾、乘黃（荒地抓）。mount.js 的 mtStat 換成問現在這一匹（zqStat），沒寫的數字＝馬（MOUNT）。
 * 存檔：S.mount 還是現在這一匹，多 k（種類，缺了＝馬）；S.zq = { herd [{ k, n, at 寄在哪一站, d 寄進去那天 }], cd { 對象: 幾時以後才再出現 }, seen { 見過 }, got { 抓到幾隻 } }，缺了補。
 * 捕捉（zqCatchAdd 登記的對象才有用；人、包括敵對的人，套索與餌都沒反應）：
 *   找：驛丞「野外的坐騎」一張卡（地點、時段、天氣、餌）；到了那張圖訊息列說一句蹄印往哪、小地圖 16 格內標金點。
 *   引：牠是野獸實體（k 'mon'，FOE 'zq_<對象>'、prey），照 beast.js 的察覺（notices）——看見人就跑、跑了記冷卻。餌放在面前一格，ZQ.lure 格內會過來吃，吃的時候只察覺貼身的。
 *   套：套索三格內，距離越近、在吃餌越容易中；沒中掉在牠腳邊可以撿。打過牠（掉過血）的那一隻套不住。
 *   馴：現成的小遊戲框架（minigame.js MGK.zq_tame），一回合一局：預告（甩、衝、停）→ 挑對應（抓緊、順著、安撫）；連錯被甩下來（輕傷一處）牠跑掉。
 * 出沒：玩家在那張圖時每小時看一次（beastHour）；一張圖同時一隻；換圖時收掉不帶進存檔；玩家不在那張圖只記冷卻。
 * 測試：window.ZQ_HIT（1 必中、0 必不中）、window.MG_TEST / window.ZQ_SEQ（馴服每回合的結果 '好'|'差'）。 */
const ZQ = { max: 6, cd: [1, 2, 4, 8], rounds: [3, 4, 5, 6], win: [2.4, 2.1, 1.8, 1.6], lure: 10, bold: 3, eat: 60, far: 14, look: 16, lasso: 20, bean: [3, 6], fat: 6, tameMins: 10 };
const ZQ_RARE = ['常見', '少見', '稀有', '絕品'], ZQ_RC = ['#9ab0bc', '#6ab0e8', '#c890f0', '#f2c040'];
// 每一種：n 名字、r 稀有（−1 買的）、pf 驛站賣價是馬的幾成（總設計 120／60／90；馬的價錢 tune_eco.js 調過，跟著比例走）、tr 特性（14 字內）、ic 特性圖示；其餘是騎起來的數字（沒寫＝馬）：
//   time 一步的分鐘倍率、spd 野獸追你時的腳程倍率、cap 馱多少、fall 摔馬機率（生手那一檔）、whistle 口哨格數、wm 換圖路程倍率、wade 涉淺水、cold 寒意不長、scare 小獸不靠近
const ZQ_KIND = {
  horse: { n: '馬', r: -1, tr: '騎著趕路快一倍', ic: 'fast' },
  donkey: { n: '驢', r: -1, pf: 0.5, tr: '馱得多・不摔人', ic: 'pack', time: 0.7, spd: 1.2, cap: 25, fall: 0, whistle: 24 },
  mule: { n: '騾', r: -1, pf: 0.75, tr: '耐走・少摔', ic: 'pack', time: 0.6, spd: 1.3, cap: 20, fall: 0.12 },
  yema: { n: '野馬', r: 0, tr: '跟馬一樣', ic: 'fast' },
  maoniu: { n: '旄牛', r: 1, tr: '不怕冷・撞不下來', ic: 'warm', time: 0.8, spd: 1.1, cap: 30, fall: 0, cold: 1 },
  jingjing: { n: '精精', r: 1, tr: '能涉淺水', ic: 'wade', wade: 1 },
  lushu: { n: '鹿蜀', r: 1, tr: '跑得快', ic: 'fast', time: 0.4, spd: 1.6, cap: 12 },
  bo: { n: '駁', r: 2, tr: '小獸不近・被打不摔', ic: 'awe', time: 0.45, spd: 1.5, fall: 0, scare: 1 },
  zouwu: { n: '騶吾', r: 2, tr: '換圖路程減半', ic: 'road', time: 0.45, spd: 1.5, wm: 0.35 },
  chenghuang: { n: '乘黃', r: 3, tr: '最快', ic: 'fast', time: 0.3, spd: 1.9, fall: 0.15 }
};
const ZQ_ORDER = Object.keys(ZQ_KIND);
const ZQ_NAMES = { donkey: ['灰灰', '老實', '小毛'], mule: ['大步', '鐵腿', '阿騾'], yema: ['野火', '白蹄', '青驄', '烏騅'], maoniu: ['墨團', '大氈', '老犛'], jingjing: ['角兒', '踏浪'],
  lushu: ['花斑', '赤尾'], bo: ['雪角', '白虎牙'], zouwu: ['五采', '長尾'], chenghuang: ['金背', '千秋'] };
function zqKindAdd(k, def) { ZQ_KIND[k] = def; if (!ZQ_ORDER.includes(k)) ZQ_ORDER.push(k); return def; }

/* ---------- 狀態 ---------- */
const zqS = () => { const z = S.zq || (S.zq = {}); for (const [k, v] of [['herd', []], ['cd', {}], ['seen', {}], ['got', {}]]) if (!z[k]) z[k] = v; return z; };
const zqCur = () => (S && S.mount && S.mount.own ? S.mount.k || 'horse' : null);
const zqAll = () => (zqCur() ? [{ k: zqCur(), n: S.mount.n, cur: 1, xr: S.mount.xr }] : []).concat(zqS().herd.map(h => ({ k: h.k, n: h.n, at: h.at, xr: h.xr })));
const zqKi = (k) => { const i = ZQ_ORDER.indexOf(k || 'horse'); return i > 0 && typeof MT_SPRK !== 'undefined' && MT_SPRK[k] ? i : 0; };
function zqStat(n) {
  const K = ZQ_KIND[zqCur() || 'horse'] || {};
  if ((n === 'anim' || n === 'gap') && K.time !== undefined) return Math.round(MOUNT[n] * K.time / MOUNT.time);   // 慢的走得慢、快的走得快
  return K[n] !== undefined ? K[n] : MOUNT[n];
}
mtStat = zqStat;
const zqName = (k) => (ZQ_KIND[k] || ZQ_KIND.horse).n;
const zqDesc = () => { const k = zqCur() || 'horse'; return k === 'horse' ? '棗紅色的馬' : `一匹${zqName(k)}（${ZQ_KIND[k].tr}）`; };
// 跑馬場、賽馬大賽只收馬與野馬（boxi_race.js rcRideWhy、cup_xishan.js need 各接一行）
const zqRaceWhy = () => (['horse', 'yema'].includes(zqCur() || 'horse') ? '' : `跑馬場只收馬，${zqName(zqCur())}不能下場`);

/* ---------- 特性接上去 ---------- */
// 騎著肯不肯踩這一格：ZQ_STEP 裡的 f(x, y, 種類) 回原因（4E 接火與冰）；rideBlock 的字照種類換名字
const ZQ_STEP = [];
const zqStepWhy = (x, y) => { const k = zqCur() || 'horse'; for (const f of ZQ_STEP) { const w = f(x, y, k); if (w) return w; } return ''; };
{ const RB0 = rideBlock; rideBlock = function (x, y) { const w = RB0(x, y) || zqStepWhy(x, y), k = zqCur(); return w && k && k !== 'horse' && k !== 'yema' ? w.replace(/馬(?!場)/g, zqName(k)) : w; }; }
{ const CR0 = coldRate; coldRate = function () { const r = CR0(); return r > 0 && mountRiding() && zqStat('cold') ? 0 : r; }; }   // 旄牛：騎著寒意不長
{ const N0 = notices; notices = function (e) { if (!e.zq && mountRiding() && zqStat('scare') && FOE[e.mon] && FOE[e.mon].beast && FOE[e.mon].lv <= 15 && !e.aw) return false; return N0(e); }; }   // 駁：小獸不主動靠近
{ const U0 = ODEF[O.MT_HORSE].use; ODEF[O.MT_HORSE].use = function (x, y) { U0.call(this, x, y); if (HEAD && HEAD.text) { HEAD.text = HEAD.text.replace('棗紅色的馬', zqDesc()); headRender(); } }; }

/* ---------- 捕捉的對象 ---------- */
// zqCatchAdd({ id, n, maps, ph 時段, wx 天氣（null 不挑）, moon 月圓前後, bait 餌的物品, rare 0–3, rounds 馴幾回合（沒給照稀有）, spr 畫哪一種（沒給＝id）, card 驛站卡上列不列, done(id, e, 名字) 成了之後 })
const ZQ_CATCH = {};
function zqCatchAdd(c) {
  c = Object.assign({ ph: ['day'], wx: null, moon: 0, rare: 0, card: 0 }, c); ZQ_CATCH[c.id] = c;
  const L = ZQ_KIND[c.id];
  FOE['zq_' + c.id] = Object.assign({ name: c.n, g: c.n[0], lv: 4, hp: 30, dmg: [1, 2], spd: 14, armor: 0, beast: true, prey: 1, pat: ['guard'], skin: [0, 0], meat: [0, 0] }, c.foe || {});
  if (!c.done && L) c.done = (id, e, n) => zqGain(id, n, e);
  return c;
}
for (const [id, maps, ph, wx, moon, bait] of [
  ['yema', ['wild', 'nanhuang'], ['day'], ['clear', 'overcast'], 0, 'soybean'],
  ['maoniu', ['danhu', 'hanyuan'], ['dawn', 'day', 'dusk'], null, 0, 'salt'],
  ['jingjing', ['miaoqun', 'fusang'], ['dawn', 'dusk'], ['clear', 'overcast', 'fog'], 0, 'radish'],
  ['lushu', ['qingqiu', 'yanzhou', 'ganyuan'], ['day'], ['clear'], 0, 'qq2_fruit'],
  ['bo', ['kunlun', 'sanwei'], ['day', 'dusk'], ['snow', 'blizzard'], 0, 'meat'],
  ['zouwu', ['heishui'], ['night'], null, 0, 'honey'],
  ['chenghuang', ['qigong', 'sanshen'], ['night'], ['clear'], 1, 'klx_shatang']]) zqCatchAdd({ id, n: ZQ_KIND[id].n, maps, ph, wx, moon, bait, rare: ZQ_KIND[id].r, card: 1 });
const zqMoon = () => { const d = SHL_TIME.dayOfSeason(S.t); return d >= 14 && d <= 16; };   // 一季 30 天當一個月：14–16 日月圓
const zqWhen = (c) => c.ph.includes(SHL_TIME.phaseOf(S.t)) && (!c.wx || c.wx.includes(wxHere())) && (!c.moon || zqMoon());
const zqHere = () => S.ents.find(e => e.zq && !e.dead);
const zqSees = (e) => playerOut() && mdist(e, P) <= seeRange() + 4 && los(e.x, e.y, P.x, P.y);
// 荒地：戶外、不在鎮上與屋裡、不在路上、安全帶外、離鎮門 25 格外、離玩家 18 格外（看不到牠冒出來）；隨機挑，不整張圖掃
function zqSpot() {
  const T = MAPS[mapId()].town;
  for (let i = 0; i < 600; i++) {
    const x = ri(2, MW - 3), y = ri(2, MH - 3), k = K(x, y);
    if (!passMon(x, y) || OB[k] || ROAD[k] || ZN[k] >= 0 || entAt(x, y) || (typeof wetGround === 'function' && wetGround(GR[k]))) continue;
    if (mdist({ x, y }, P) < 18 || safeAt(x, y) || inTown(x, y) || LAIRS.some(l => Math.abs(l.x - x) + Math.abs(l.y - y) < 14) || (T && T.gates.some(([gx, gy]) => Math.abs(gx - x) + Math.abs(gy - y) < 25))) continue;
    return [x, y];
  }
  return null;
}
const ZQ_DIR = ['東', '東南', '南', '西南', '西', '西北', '北', '東北'];
const zqDirTo = (e) => ZQ_DIR[(Math.round(Math.atan2(e.y - P.y, e.x - P.x) / (Math.PI / 4)) + 8) % 8];
function zqSpawn(c, at) {
  const p = at || zqSpot(); if (!p) return null;
  const e = mkMon('zq_' + c.id, p[0], p[1], 'Z' + S.uid++); e.zq = c.id; S.ents.push(e);
  return e;
}
// 每小時、到了一張圖：條件對、冷卻過了、圖上沒有別的一隻就放一隻；條件過了、玩家沒看著就收掉
function zqHour() {
  if (!S || !outdoors() || S.over) return;
  const m = mapId(), z = zqS(), cur = zqHere();
  if (cur && !cur.fl && !cur.held && !zqWhen(ZQ_CATCH[cur.zq]) && !zqSees(cur)) { cur.dead = cur.hid = 1; return; }
  if (cur) return;
  // 同一時段有幾種：一天輪一種（8M；原本永遠是先登記的那種）
  const cs = Object.values(ZQ_CATCH).filter(c => c.maps.includes(m) && (z.cd[c.id] || 0) <= S.t && zqWhen(c)), c = cs[day() % cs.length];
  if (c) zqSpawn(c);
}
{ const BH0 = beastHour; beastHour = function () { BH0(); zqHour(); }; }
{ const GM0 = gotoMap; gotoMap = function (id, x, y) { S.ents = S.ents.filter(e => !e.zq); GM0(id, x, y); zqHour(); }; }   // 野外坐騎不跟著存進別張圖
// 跑了（嚇跑、挨打、馴失敗）：記冷卻，訊息列說幾天後再來
function zqScare(e, why) {
  if (e.fl) return; const c = ZQ_CATCH[e.zq], n = ZQ.cd[c.rare] || 1;
  e.fl = 1; e.held = 0; zqS().cd[c.id] = S.t + n * 1440; UI.emote(e, '!');
  if (why !== '') log(`${why || c.n + '看見了你，掉頭就跑。'}${n === 1 ? '明天以後' : ` ${n} 天以後`}才會再來。`, 'bad');
}
function zqTurn(e) {
  const c = ZQ_CATCH[e.zq]; if (!c || e.held) return;
  if (e.hp < e.mhp && !e.hurt) { e.hurt = 1; zqScare(e, `${c.n}挨了打，驚得撒腿就跑。打過的馴不了。`); }
  if (zqSees(e) && !zqS().seen[c.id]) zqS().seen[c.id] = 1;
  if (!e.told && playerOut() && !e.fl) { e.told = 1; log(`地上有新鮮的${c.n}蹄印，往${zqDirTo(e)}邊去了（約 ${mdist(e, P)} 步）。`, 'good'); }   // 找：到了這張圖（出了鎮）說一句往哪
  if (e.fl) { fleeStep(e); if (mdist(e, P) > ZQ.far && !zqSees(e)) e.dead = e.hid = 1; return; }
  if (e.eat > S.t) { if (playerOut() && mdist(e, P) <= 1) zqScare(e, `${c.n}察覺你貼上來了，丟下餌就跑。`); return; }
  const b = S.gitems.find(g => g.id === c.bait && Math.abs(g.x - e.x) + Math.abs(g.y - e.y) <= ZQ.lure);
  if (b ? playerOut() && mdist(e, P) <= ZQ.bold : notices(e)) return zqScare(e);   // 聞到餌就大膽些：人在 ZQ.bold 格外不理
  if (b) {
    if (Math.abs(b.x - e.x) + Math.abs(b.y - e.y) <= 1) {
      if (--b.n <= 0) S.gitems.splice(S.gitems.indexOf(b), 1);
      e.eat = S.t + ZQ.eat; UI.emote(e, '♪'); log(`${c.n}低頭吃起${itemName({ id: c.bait })}。現在靠近到三格內丟套索。`, 'good'); return;
    }
    stepTo(e, b.x, b.y); return;
  }
  if (rnd() < 0.3) wander(e, e.hx, e.hy, 6);
}
{ const MT0 = monTurn; monTurn = function (e) { return e.zq ? zqTurn(e) : MT0(e); }; }
{ const MM0 = miniMon; miniMon = function (e) { return e.zq && mdist(e, P) <= ZQ.look ? ['#f2d040', 2] : MM0(e); }; }
// 撞上去：不打（要打得先拔武器）；說一句怎麼抓
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  const e = S && !S.over && entAt(P.x + dx, P.y + dy);
  if (e && e.zq && !atk && !P.stance) { P.face = [dx, dy]; if (dx) P.fx = dx; say(P, zqHint(e) || '牠是野的。'); UI.stopAuto(); return false; }
  return TM0(dx, dy, atk);
}; }

/* ---------- 引：放餌；套：套索 ---------- */
Object.assign(ITEMS, { zq_lasso: { n: '套索', t: 'tool', v: ZQ.lasso, w: 2, ic: 'lasso', verb: '丟套索', desc: '三格內套野外的坐騎。沒套中掉在地上，可以撿回來。對人沒用。' } });
CK.pi.recipes.push({ id: 'v_zq_lasso', grade: 'fan', name: '套索', g: '索', ic: 'zq_lasso', main: 'hou', min: 2, minCount: 1, items: null, lead: null, method: null, mats: { leather_t: 1 }, use: {}, src: { start: true }, outItem: 'zq_lasso', eff: '三格內套野外的坐騎' });
const zqTarget = (r) => S.ents.filter(e => e.zq && !e.dead && !e.fl && mdist(e, P) <= r && los(P.x, P.y, e.x, e.y)).sort((a, b) => mdist(a, P) - mdist(b, P))[0];
function zqLasso(idx) {
  const e = zqTarget(3);
  if (!e) { const f = S.ents.find(x => x.zq && x.fl && !x.dead && mdist(x, P) <= 3); log(f ? `${ZQ_CATCH[f.zq].n}已經跑了。` : '三格內沒有能套的獸。'); return; }   // 人（包括敵對的人）、別的野獸：沒反應，不花時間、套索不丟
  const c = ZQ_CATCH[e.zq];
  if (e.hurt) { log(`${c.n}身上帶傷，見了繩子就驚。打過的馴不了。`, 'bad'); return zqScare(e, ''); }
  if (ZQ_KIND[c.id] && zqAll().length >= ZQ.max) return log(`你的坐騎已經 ${ZQ.max} 匹了，驛站寄不下。`, 'bad');
  const d = mdist(e, P), p = Math.min(0.95, [0, 0.9, 0.75, 0.6][d] + (e.eat > S.t ? 0.15 : 0)), hit = window.ZQ_HIT !== undefined ? !!window.ZQ_HIT : rnd() < p;
  P.fx = e.x > P.x ? 1 : e.x < P.x ? -1 : P.fx; UI.float(e.x, e.y, '套索', '#e8c860'); removeItem(idx, 1);
  if (!hit) {
    S.gitems.push({ x: e.x, y: e.y, id: 'zq_lasso', n: 1, z: -1 });
    zqScare(e, `套索落空，掉在${c.n}原本站的地方（可以撿回來）。${c.n}受驚跑了，`); passTime(2, {}); UI.refresh(); return;
  }
  log(`套中了！${c.n}又踢又跳——穩住牠。`, 'good'); zqTame(e);
}
// 餌：這張圖上有愛吃牠的對象才放（不然照常吃掉、用掉）；放在面前一格，擠就放腳下
function zqBait(idx) {
  const it = P.inv[idx], e = it && zqHere(), c = e && ZQ_CATCH[e.zq]; if (!c || c.bait !== it.id || e.fl) return false;
  const f = P.face || [P.fx || 1, 0], x = P.x + f[0], y = P.y + f[1], ok = passable(x, y) && !entAt(x, y) && !OB[K(x, y)];
  const at = ok ? [x, y] : [P.x, P.y], g = S.gitems.find(q => q.x === at[0] && q.y === at[1] && q.id === it.id);
  if (g) g.n++; else S.gitems.push({ x: at[0], y: at[1], id: it.id, n: 1, z: -1 });
  removeItem(idx, 1); log(`你把${itemName({ id: it.id })}放在地上。${c.n}在 ${ZQ.lure} 格內聞得到。退開 ${ZQ.bold + 1} 格以上等牠來吃。`, 'good');
  passTime(2, {}); UI.refresh(); return true;
}
{ const UI0 = useItem; useItem = function (idx) { const it = P.inv[idx]; if (it && it.id === 'zq_lasso') return zqLasso(idx); if (it && zqBait(idx)) return; return UI0(idx); }; }
// 提示列：附近有一隻，告訴玩家這一步該做什麼
function zqHint(e) {
  const c = ZQ_CATCH[e.zq], bait = itemName({ id: c.bait }), ls = countItem('zq_lasso') ? '' : '（身上沒有套索）';
  if (e.fl) return `${c.n}受驚跑了`;
  if (e.hurt) return `${c.n}帶傷・馴不了`;
  if (e.eat > S.t) return `${c.n}在吃餌・三格內用套索${ls}`;
  return countItem(c.bait) ? `${c.n}怕人・把${bait}放在地上引牠` : `${c.n}怕人・要用${bait}當餌，三格內丟套索${ls}`;
}
{ const H0 = hintText; hintText = function () { const t = H0(), e = S.ents.find(x => x.zq && !x.dead && mdist(x, P) <= 10 && los(P.x, P.y, x.x, x.y)); return e ? zqHint(e) + (t ? '　｜　' + t : '') : t; }; }

/* ---------- 馴：小遊戲（minigame.js 的框架，一回合一局） ---------- */
const ZQ_ACT = [['甩', 'shake', '抓緊', 'grip'], ['衝', 'charge', '順著', 'follow'], ['停', 'halt', '安撫', 'soothe']];   // 預告 → 對的那一個
const ZQ_KEY = { Digit1: 0, Numpad1: 0, Digit2: 1, Numpad2: 1, Digit3: 2, Numpad3: 2 };
MGAME_KIND.zq_tame = 'zq_tame'; MGAME_TITLE.zq_tame = '馴服'; MGAME_HINT.zq_tame = '看牠頭上的預告，按 1 抓緊、2 順著、3 安撫';
MGK.zq_tame = {
  init(g) { const T = g.T || {}; g.a = Math.floor(Math.random() * 3); g.win = (ZQ.win[T.rare] || 2.4) + 0.1 * Math.floor((g.lv || 0) / 10); g.show = T.rare >= 2 && Math.random() < 0.5 ? g.win / 2 : g.win; },
  tick(g, t) { if (t > g.win) { g.pick = -1; g.res = '差'; } },
  key(g, code) { const i = ZQ_KEY[code]; if (i === undefined) return; g.pick = i; g.res = i === g.a ? '好' : '差'; },
  draw(x, g, t) {
    eeLo(x, 'meadow', eeMgMeadow);
    const k = g.spr || 'yema', fr = ZQ_WSPR[k] && ZQ_WSPR[k][0][((t * 4) | 0) % 2]; let dx = 0, dy = 0;
    if (g.res) { const u = t - g.te; if (g.a === 0) dx = Math.round(Math.sin(u * 40) * 3); else if (g.a === 1) dx = -Math.round(Math.min(1, u * 3) * 14); else dy = 0; }
    else dy = ((t * 3) | 0) % 2;
    if (fr) x.drawImage(fr, 48 + dx, 12 - dy);
    if (g.idle) return;
    // 預告：牠頭上
    if (g.res || t < g.show) { eeMgSpot(x, 72, 0, '#ffd84a', 18); x.drawImage(zqIco(ZQ_ACT[g.a][1]), 75, 3); }
    // 一閃就沒了：只剩問號
    else { eeMgSpot(x, 72, 0, '#a8b0c0', 18, '#4a5064'); x.drawImage(zqIco('ask'), 75, 3); }
    const left = g.res ? 0 : Math.max(0, 1 - t / g.win); R(x, '#c8a860', 8, 35, 104, 5); x.fillStyle = OUT; x.fillRect(9, 36, 102, 4); x.fillStyle = left > 0.35 ? '#ffd84a' : '#ff5a48'; x.fillRect(10, 37, Math.round(100 * left), 2);
    // 對錯、你挑的那一個
    if (g.res) { eeMgSpot(x, 4, 4, '#c8a860', 16); if (g.pick >= 0) eeMgSpot(x, 20, 4, '#c8a860', 16); x.drawImage(zqIco(g.res === '好' ? 'ok' : 'no'), 6, 6); if (g.pick >= 0) x.drawImage(zqIco(ZQ_ACT[g.pick][3]), 22, 6); }
  }
};
let ZQ_T = null;   // 正在馴的那一場（面板看）
function zqTame(e) {
  const c = ZQ_CATCH[e.zq]; e.held = 1;
  const T = ZQ_T = { c, e, rare: c.rare, need: c.rounds || ZQ.rounds[c.rare] || 3, ok: 0, miss: 0, lim: 2 + (rideLv() >= 50 ? 1 : 0), res: null, msg: '', name: pick(ZQ_NAMES[c.id] || MT_NAMES), g: null };
  const fin = (r) => {   // 一回合的結果
    if (r === '好') { T.ok++; T.miss = 0; T.msg = `對了！還要 ${T.need - T.ok} 回合。`; } else { T.miss++; P.fat = clamp(P.fat + ZQ.fat, 0, 100); T.msg = `錯了，疲累 +${ZQ.fat}。再錯 ${T.lim - T.miss} 次會被甩下來。`; }
    if (T.ok >= T.need) return zqTameEnd(T, 1);
    if (T.miss >= T.lim) return zqTameEnd(T, 0);
    return null;
  };
  const go = () => {
    if ((window.ZQ_SEQ && window.ZQ_SEQ.length) || window.MG_TEST) {   // 測試：不玩，照給的結果一回合一回合算
      while (!T.res) { const f = window.ZQ_SEQ && window.ZQ_SEQ.length ? window.ZQ_SEQ.shift() : window.MG_TEST; if (!f) break; fin(f === '好' ? '好' : '差'); }
      renderPanel(); return;
    }
    T.g = mgameStart('zq_tame', rideLv(), (res) => { fin(res); T.g = null; if (PANEL && PANEL.zq && !T.res) go(); else renderPanel(); });
    Object.assign(T.g, { T, spr: c.spr || c.id }); MGK.zq_tame.init(T.g);
  };
  openPanel({ zq: 1, locked: 1,
    render() {
      const g = MGAME && MGAME.panel === this ? MGAME : null;
      requestAnimationFrame(() => { if (PANEL === this && !MGAME) mgameDraw({ k: 'zq_tame', idle: 1, spr: c.spr || c.id }, 0); });
      const bar = Array.from({ length: T.need }, (_, i) => `<i class="${i < T.ok ? 'on' : ''}"></i>`).join(''), hp = Array.from({ length: T.lim }, (_, i) => `<i class="${i < T.lim - T.miss ? 'on' : ''}"></i>`).join('');
      const legend = ZQ_ACT.map(a => `<span><img src="${zqIcoURL(a[1])}" alt="${a[0]}">${a[0]}→<img src="${zqIcoURL(a[3])}" alt="${a[2]}">${a[2]}</span>`).join('');
      const btns = T.res ? (T.res === 'ok' ? optHTML({ act: 'rename', label: '換個名字' }) + optHTML({ act: 'done', label: `就叫「${T.name}」` }) : optHTML({ act: 'done', label: '起身' }))
        : ZQ_ACT.map((a, i) => `<button class="opt zqa z${i}" type="button" data-act="pick" data-arg="${i}"${g ? '' : ' disabled'}><img src="${zqIcoURL(a[3])}" alt=""><span>${a[2]}</span></button>`).join('') + (g ? '' : optHTML({ act: 'go', label: T.ok + T.miss ? '下一回合（空白鍵）' : '開始（空白鍵）' })) + optHTML({ act: 'quit', label: '放手', cls: 'ghost' });
      return { title: `<div class="who"><img src="${zqHeadURL(c.spr || c.id)}" alt=""><div class="nm">馴服・${esc(c.n)}<small>${ZQ_RARE[c.rare]}</small></div></div>`, cls: 'wide zqt',
        body: `<div class="zqbar"><span title="馴服">馴服 ${bar}</span><span title="還能錯幾次">容錯 ${hp}</span></div>`
          + `<div class="mg" style="width:480px"><canvas class="mgc" width="${MGW}" height="${MGH}" style="width:480px;height:160px"></canvas><p class="mg-tip">${T.res ? '' : g ? MGAME_HINT.zq_tame : '牠頭上會冒出預告，照著挑對應'}</p></div>`
          + `<div class="zqleg">${legend}</div>` + `<p class="say zqmsg${T.res === 'ok' ? ' me' : g && g.res === '差' || T.res === 'no' ? ' bad' : ''}">${esc(g && g.res ? (g.res === '好' ? '對了！' : g.pick < 0 ? `太慢了，${ZQ_ACT[g.a][0]}該${ZQ_ACT[g.a][2]}。疲累 +${ZQ.fat}。` : `錯了，${ZQ_ACT[g.a][0]}該${ZQ_ACT[g.a][2]}。疲累 +${ZQ.fat}。`) : T.msg || '　')}</p>` + `<div class="acts zqacts">${btns}</div>` };
    },
    key(code) {
      if (MGAME && MGAME.panel === this) return code === 'Escape' ? true : mgameKey(code);
      if (T.res) { if (['Enter', 'NumpadEnter', 'Space'].includes(code)) { this.on.done(); return true; } return code === 'Escape' || false; }
      if (code === 'Space' || code === 'Enter') { go(); renderPanel(); return true; }
      return code === 'Escape';
    },
    on: {
      go() { if (!MGAME && !T.res) go(); },
      pick(i) { if (MGAME && MGAME.panel === this) mgameKey('Digit' + (+i + 1)); },
      quit() { if (MGAME) mgameStop(); zqTameEnd(T, 0, 1); },
      rename() { const L = ZQ_NAMES[c.id] || MT_NAMES; T.name = L[(L.indexOf(T.name) + 1) % L.length]; },
      done() { const r = T.res; ZQ_T = null; this.locked = 0; closePanel(); if (r === 'ok') { c.done(c.id, e, T.name); zqS().got[c.id] = (zqS().got[c.id] || 0) + 1; } passTime(ZQ.tameMins, {}); UI.refresh(); }
    } });
}
// 收尾：ok 成了；不然被甩下來（輕傷一處）或自己放手，牠都跑掉
function zqTameEnd(T, ok, quit) {
  const c = T.c, e = T.e; T.res = ok ? 'ok' : 'no'; e.held = 0; zqS().cd[c.id] = S.t + (ZQ.cd[c.rare] || 1) * 1440;
  if (ok) { T.msg = `${c.n}不再踢了，低頭讓你摸牠的脖子。給牠取個名字吧。`; log(`你馴服了${c.n}！`, 'good'); gainProf('qima', 4); return T.res; }
  e.held = 0; zqScare(e, quit ? `你鬆了手，${c.n}甩開繩子跑了，` : '');
  if (!quit) { if (typeof wnAdd === 'function') wnAdd('cut', 1, c.n); UI.float(P.x, P.y, '被甩下來', '#ff7a6b'); T.msg = `你被${c.n}甩了下來，${typeof wnAdd === 'function' ? '身上添了一處輕傷' : '摔得不輕'}。牠跑了，${ZQ.cd[c.rare] === 1 ? '明天以後' : ZQ.cd[c.rare] + ' 天以後'}才會再來。`; log(T.msg, 'bad'); }
  else T.msg = lastLog();
  return T.res;
}

/* ---------- 成了：牠成為現在這一匹，原本那一匹自己回最近的驛站寄著 ---------- */
function zqGain(k, n, e) {
  const z = zqS(), M = S.mount;
  if (M && M.own) { const at = M.lost || mtHome(M.ride ? mapId() : M.map, M.ride ? P.x : M.x); z.herd.push({ k: M.k || 'horse', n: M.n, at, d: day(), xr: M.xr }); log(`原本的${M.n}自己走回${COACH_STOPS[at].n}寄著。`, 'sys'); }
  S.mount = { own: 1, k, n, map: mapId(), x: e.x, y: e.y, d: 3, ride: 0, tie: 0, since: S.t, lost: null, acc: 0, xr: xrNew(k, n) };
  e.dead = e.hid = 1; mountSync();
  log(`「${n}」是你的了。走到牠旁邊按 V 上去。`, 'good'); UI.refresh(); return S.mount;
}

/* ---------- 驛站：我的坐騎（換一匹、買）、野外的坐騎（打聽卡） ---------- */
const zqFee = (h) => Math.round(MOUNT.feed * Math.max(1, day() - h.d) * (h.xr && xrT(h.xr).fee || 1));   // 寄著的每天草料錢（現成的 MOUNT.feed）
const zqAtStn = (s) => { const M = S.mount; if (!M || !M.own) return true; if (M.lost === s || mountRiding() && stnNear() === s) return true; const c = COACH_STOPS[s]; return M.map === c.map && Math.abs(M.x - c.cart[0]) + Math.abs(M.y - c.cart[1]) <= MOUNT.near; };
function zqSwap(i, s) {
  const z = zqS(), h = z.herd[i], M = S.mount; if (!h || h.at !== s) return '';
  if (!zqAtStn(s)) return `先把${M.n}牽到這一站，才換得了。`;
  const fee = zqFee(h); if (P.gold < fee) return '銀兩不夠。';
  if (mountRiding()) mountOff(1, 1);
  P.gold -= fee; z.herd.splice(i, 1);
  if (M && M.own) z.herd.push({ k: M.k || 'horse', n: M.n, at: s, d: day(), xr: M.xr });
  const p = stnPark(s); S.mount = { own: 1, k: h.k, n: h.n, map: COACH_STOPS[s].map, x: p[0], y: p[1], d: 3, ride: 0, tie: 1, since: S.t, lost: null, acc: 0, xr: h.xr };
  mountSync(); UI.refresh(); return `付了 ${fee} 兩草料錢，牽出${h.n}。${M && M.own ? `${M.n}留在這裡寄著。` : ''}`;
}
const zqPrice = (k) => (k === 'horse' ? MOUNT.price : Math.round(MOUNT.price * ZQ_KIND[k].pf));
function zqBuy(k, s) {
  const K = ZQ_KIND[k], price = zqPrice(k);
  if (zqAll().length >= ZQ.max) return `你的坐騎已經 ${ZQ.max} 匹了。`;
  if (P.gold < price) return '銀兩不夠。';
  if (!S.mount || !S.mount.own) { if (k === 'horse') { mountBuy(s); return lastLog(); } P.gold -= price; const p = stnPark(s); S.mount = { own: 1, k, n: pick(ZQ_NAMES[k]), map: COACH_STOPS[s].map, x: p[0], y: p[1], d: 3, ride: 0, tie: 1, since: S.t, lost: null, acc: 0 }; S.mount.xr = xrNew(k, S.mount.n); mountSync(); UI.refresh(); return `你買下一匹${K.n}，取名「${S.mount.n}」，拴在拴馬樁上。`; }
  P.gold -= price; const n = pick(ZQ_NAMES[k] || MT_NAMES); zqS().herd.push({ k, n, at: s, d: day(), xr: xrNew(k, n) }); UI.refresh(); return `你買下一匹${K.n}「${n}」，先寄在這一站。`;
}
const ZQ_TR_IC = { fast: 'charge', pack: 'pack', warm: 'day', wade: 'wade', awe: 'awe', road: 'follow' };
function zqCard(o) {   // 一張卡：頭像、名字、種類、特性；act 有給就點得下去
  const K = ZQ_KIND[o.k] || ZQ_KIND.horse, ic = ZQ_TR_IC[K.ic];
  return `<button class="cg zqcg${o.on ? ' on' : ''}" type="button"${o.act ? ` data-act="${o.act}" data-arg="${o.arg}"` : ' disabled'} title="${esc(K.n + '：' + K.tr + (o.xr ? '\n' + xrTip(o.xr) : ''))}">`
    + `<img src="${zqHeadURL(o.k)}" alt=""><b>${esc(o.n)}</b><small>${K.n}${K.r >= 0 ? '・' + ZQ_RARE[K.r] : ''}</small><span class="zqtr">${ic ? `<img src="${zqIcoURL(ic)}" alt="">` : ''}${esc(K.tr)}</span>${xrMini(o.xr)}<em>${o.em || ''}</em></button>`;
}
function zqStable(e, s) {
  openPanel({ e, msg: '',
    render() {
      const z = zqS(), M = S.mount;
      const mine = (M && M.own ? [zqCard({ k: M.k || 'horse', n: M.n, xr: M.xr, act: zqAtStn(s) ? 'park' : M.ride ? '' : 'call', arg: s, em: zqAtStn(s) ? `${M.ride ? '騎著' : '在這一站'}・點了寄放` : `在${mtWhere(M)}<br>運來・${xrCallFee(s)} 兩`, on: 1 })] : [])
        .concat(z.herd.map((h, i) => zqCard({ k: h.k, n: h.n, xr: h.xr, act: h.at === s ? 'swap' : 'haul', arg: i, em: h.at === s ? `換這一匹・${zqFee(h)} 兩` : `寄在${COACH_STOPS[h.at].n}<br>運來換・${xrHaulFee(h.at, s) + zqFee(h)} 兩` })));
      const buy = ['horse', 'donkey', 'mule'].map(k => zqCard({ k, n: `買一匹${ZQ_KIND[k].n}`, act: 'buy', arg: k, em: `${zqPrice(k)} 兩` }));
      const gear = [['zq_lasso', 1, ZQ.lasso], ['soybean', ZQ.bean[0], ZQ.bean[1]]].map(([id, n, p]) => `<button class="cg" type="button" data-act="gear" data-arg="${id}"><img src="${itemIconURL(id)}" alt=""><b>${ITEMS[id].n}${n > 1 ? ' ×' + n : ''}</b><small>身上 ${countItem(id)}</small><em>${p} 兩</em></button>`);
      return { title: whoHTML(e), cls: 'wide zqp',
        body: `<p class="say">${hl(this.msg || '「寄在驛站的，每天草料錢照算。」')}</p><h3 class="sec">我的坐騎 ${zqAll().length}／${ZQ.max}<small style="float:right">銀兩 ${P.gold}</small></h3><div class="cgrid">${mine.join('') || emptyHTML('還沒有坐騎。')}</div>`
          + `<h3 class="sec">驛站買得到</h3><div class="cgrid">${buy.join('')}${gear.join('')}${xrGearCards()}</div><div class="acts">${optHTML({ act: 'wild', label: '野外的坐騎' })}${optHTML({ act: 'back', label: '回去', cls: 'ghost' })}</div>` };
    },
    on: {
      haul(i) { this.msg = xrHaul(+i, s); }, park() { this.msg = xrPark(s); }, call() { this.msg = xrCall(s); }, xrg(k) { this.msg = xrBuyGear(k); },
      swap(i) { this.msg = zqSwap(+i, s); }, buy(k) { this.msg = zqBuy(k, s); },
      gear(id) { const [n, p] = id === 'zq_lasso' ? [1, ZQ.lasso] : ZQ.bean; if (P.gold < p) { this.msg = '銀兩不夠。'; return; } P.gold -= p; addItem(id, n); this.msg = `你買了${ITEMS[id].n}${n > 1 ? ' ×' + n : ''}。`; UI.refresh(); },
      wild() { zqWild(e, s); }, back() { interactPanel(e); }
    } });
}
const ZQ_PH = (c) => (c.moon ? ['night', '月圓的夜'] : c.ph.length > 2 ? ['day', '天亮著'] : c.ph.includes('night') ? ['night', '夜裡'] : c.ph.includes('day') ? ['day', c.ph.length > 1 ? '白天到黃昏' : '白天'] : ['dusk', '清晨、黃昏']);
const ZQ_WX = (c) => (!c.wx ? ['any', '不挑天氣'] : c.wx.includes('snow') ? ['snow', '下雪'] : c.wx.length === 1 ? ['clear', '晴天'] : c.wx.includes('fog') ? ['clear', '不下雨'] : ['clear', '晴或陰']);
function zqWild(e, s) {
  openPanel({ e,
    render() {
      const z = zqS(), cell = (img, t, tip) => `<span class="qbcl" title="${esc(tip || t)}"><img src="${img}" alt=""><b>${esc(t)}</b></span>`;
      const cards = Object.values(ZQ_CATCH).filter(c => c.card).map(c => {
        const seen = z.seen[c.id] || z.got[c.id], ph = ZQ_PH(c), wx = ZQ_WX(c), back = (z.cd[c.id] || 0) > S.t ? Math.ceil((z.cd[c.id] - S.t) / 1440) : 0;
        return `<div class="zqc"><img src="${zqHeadURL(c.id, !seen)}" alt=""><div class="zqnm"><b>${esc(c.n)}</b><small><i class="zqrk" style="background:${ZQ_RC[c.rare]}"></i>${ZQ_RARE[c.rare]}${z.got[c.id] ? '・抓過' : ''}${back ? `・${back} 天後` : ''}</small></div>`
          + cell(qbIco('pin'), c.maps.map(m => MAPS[m].name.replace(/^.*・/, '')).join('・'), '荒地：離鎮遠、路外') + cell(zqIcoURL(ph[0]), ph[1], c.moon ? '每季 14–16 日的夜裡' : '') + cell(zqIcoURL(wx[0]), wx[1])
          + cell(itemIconURL(c.bait), itemName({ id: c.bait }), '愛吃的餌：放在地上引牠過來') + cell(zqIcoURL(ZQ_TR_IC[ZQ_KIND[c.id].ic]), ZQ_KIND[c.id].tr, '騎起來') + '</div>';
      });
      return { title: whoHTML(e), cls: 'wide zqp', body: `<p class="say">「好坐騎是自己進荒地套回來的。找、引、套、馴，卡上寫著牠們的脾氣。」</p><div class="zqcs">${cards.join('')}</div><div class="acts">${optHTML({ act: 'back', label: '回去', cls: 'ghost' })}</div>` };
    },
    on: { back() { zqStable(e, s); } } });
}
const zqMenuOpts = (e, s) => [{ label: '我的坐騎・換一匹・買', fn: () => zqStable(e, s) }, { label: '野外的坐騎', fn: () => zqWild(e, s) }];

document.head.insertAdjacentHTML('beforeend', `<style>
.zqp .cgrid { grid-template-columns: repeat(5, 1fr); }
.zqcg.on { box-shadow: inset 0 0 0 1px var(--accent); }
.zqtr { display: flex; align-items: center; gap: 4px; font-size: 12px; color: var(--paper); } .zqtr img { width: 12px; height: 12px; image-rendering: pixelated; }
.zqcs { display: grid; gap: 4px; }
.zqc { display: grid; grid-template-columns: 48px 72px 1.75fr 1.3fr 1.1fr 1fr 1.9fr; gap: 4px; align-items: center; padding: 3px 6px; background: rgba(23,37,46,.9); border: 2px solid #070b0e; box-shadow: inset 0 0 0 1px var(--line); }
.zqnm { display: grid; } .zqnm b { font: 700 15px var(--f-story); color: var(--accent); } .zqnm small { display: flex; align-items: center; gap: 4px; color: var(--muted); font-size: 12px; white-space: nowrap; }
.zqrk { width: 10px; height: 10px; border-radius: 50%; }
.zqc .qbcl { padding: 2px 4px; gap: 4px; } .zqc .qbcl img { width: 18px; height: 18px; }
.zqbar { display: flex; gap: 18px; margin-bottom: 4px; font-size: 13px; } .zqbar i { display: inline-block; width: 14px; height: 10px; margin-left: 3px; background: #2a3d47; box-shadow: 0 0 0 1px #000; } .zqbar i.on { background: var(--good); }
.zqbar span + span i.on { background: #e8a090; }
.zqmsg.bad { color: #f0a090; } .zqmsg.me { color: var(--good); }
.zqcg > img, .zqc > img { width: 48px; height: 42px; image-rendering: pixelated; }
.zqleg { display: flex; gap: 14px; justify-content: center; font-size: 13px; color: var(--paper); margin: 4px 0; } .zqleg span { display: flex; align-items: center; gap: 2px; } .zqleg img { width: 24px; height: 24px; image-rendering: pixelated; }
.zqacts .zqa { display: flex; align-items: center; gap: 6px; } .zqacts .zqa img { width: 24px; height: 24px; image-rendering: pixelated; }
.zqa.z0 { box-shadow: inset 0 0 0 2px #d84a3a; } .zqa.z1 { box-shadow: inset 0 0 0 2px #e8b830; } .zqa.z2 { box-shadow: inset 0 0 0 2px #4a8ad8; }
</style>`);
