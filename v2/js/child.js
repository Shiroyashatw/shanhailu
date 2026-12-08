'use strict';
/* V2-GB 孩童保護框架（照 docs/specs/SPEC-CHILD.md，Q1–Q6 取建議）。硬規則，不是機率：
 * 1. 誰是孩子：childIs(e)（鎮民 job 'kid' 或畫成小孩 look.kid）。原本零散的 isKid（hand.js）、victimTag 'weak'（law.js）、casino／pit 的 look.kid 都還在，這裡是總閘。
 * 2. 對孩子只出現「照顧類」的動作：頭上按鈕（act.js headOpen，任何系統開的都過這裡）與 talkOpts 都只留 CHILD_CARE 裡的 act；
 *    沒登記的動作一律不出現（不是變灰）。別項登記：childCare('act1', 'act2')；CHILD_NEVER 裡的（下手、動手、偷、綁…）登記了也不收，console.error。
 * 3. 名單篩選：childOk(x) 成年才回 true（x 可以是人、DEF 代號、{ age }、{ kid }）；childPick(list) 篩掉孩子。別項用 typeof childOk === 'function' 守著叫。
 * 4. 扣血與致死的入口全擋：attack、strike、hitOn、spellFx、provoke、knockDown、killEnt、threaten、drugIt、stealAttempt、rob（孩子不會被打、迷、偷、殺）。
 *    鎮民沒有飢餓、疾病、陷阱的數值（只有玩家有），所以那幾樣不必擋。每一步再對一次（childGuard）：有孩子掉血、倒下、死就記進 CHILD_HURT 並還原（亂走測試看這個）；被全鎮翻臉帶成敵對的改成跑開。
 * 5. 兇名的人在這張圖的鎮上：孩子回家待著（床邊），不出現在街上。
 * 6. 照顧類「送回家」：傍晚以後孩子還在外面，頭上多一顆，按了他就回家。 */

const childIs = (e) => !!e && e.k === 'npc' && !!DEF[e.def] && (DEF[e.def].job === 'kid' || !!(DEF[e.def].look && DEF[e.def].look.kid));
function childOk(x) {
  if (!x) return true;
  if (typeof x === 'string') return !DEF[x] || !childIs({ k: 'npc', def: x });
  if (x.k) return !childIs(x);
  if (x.age !== undefined) return x.age >= 16;
  return !x.kid;
}
const childPick = (list) => list.filter(childOk);

const CHILD_CARE = new Set(['talk', 'gift', 'kid_home', 'kid_shelter', 'back', 'walk']);
const CHILD_NEVER = ['crime', 'steal', 'threat', 'attack', 'drug', 'kill', 'knock', 'search', 'toll', 'rob', 'kidnap', 'traffic', 'hire', 'recruit', 'draft', 'loan', 'enforce', 'wager_person', 'arena', 'sacrifice'];
function childCare(...acts) {
  for (const a of acts) { if (CHILD_NEVER.includes(a)) { console.error(`childCare：${a} 不能登記成照顧類`); continue; } CHILD_CARE.add(a); }
}
const CHILD_HURT = window.CHILD_HURT = [];   // 孩子掉血、倒下、死的紀錄（應該永遠是空的）
const childSay = () => SHL_DATA.CHILD_STR ? SHL_DATA.CHILD_STR.deny : '他還小。';

/* ---------- 頭上的按鈕與 talkOpts：只留照顧類 ---------- */
const careOnly = (o) => o.filter(x => CHILD_CARE.has(x.act));
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) { const o = to0(e, sub, atk); return childIs(e) ? (sub ? [] : careOnly(o)) : o; }; }
{ const ho0 = headOpen;
  headOpen = function (def) {
    if (def && def.kind === 'ent' && childIs(def.e)) {
      const r0 = def.rows; def.sub = 0; def.atk = 0;
      def.rows = function () { const rs = r0.call(this).map(careOnly).filter(r => r.length); return rs.length ? rs : [[]]; };   // 全濾光（睡著只剩叫醒）也要留一排空的，數字鍵才不會出錯
      if (def.on) for (const k of Object.keys(def.on)) if (!CHILD_CARE.has(k)) delete def.on[k];
    }
    return ho0(def);
  };
}

/* ---------- 扣血、致死的入口 ---------- */
{ const f0 = attack; attack = function (a, d) { if (childIs(a) || childIs(d)) return 0; return f0(a, d); }; }
{ const f0 = strike; strike = function (e, o) { if (childIs(e)) return 0; return f0(e, o); }; }
{ const f0 = hitOn; hitOn = function (e, o) { if (childIs(e)) { log(childSay()); return 0; } return f0(e, o); }; }
{ const f0 = spellFx; spellFx = function (id, e) { if (childIs(e)) return; return f0(id, e); }; }
{ const f0 = provoke; provoke = function (e) { if (childIs(e)) return; return f0(e); }; }
{ const f0 = knockDown; knockDown = function (e, how, knew) { if (childIs(e)) return; return f0(e, how, knew); }; }
{ const f0 = killEnt; killEnt = function (e, by) { if (childIs(e)) { e.hp = Math.max(1, e.hp); return; } return f0(e, by); }; }
{ const f0 = threaten; threaten = function (e) { if (childIs(e)) return { ok: false, t: childSay() }; return f0(e); }; }
{ const f0 = drugIt; drugIt = function (e, go) { if (childIs(e)) return log(childSay()); return f0(e, go); }; }
{ const f0 = stealAttempt; stealAttempt = function (e, idx, go) { if (childIs(e)) return log(childSay()); return f0(e, idx, go); }; }
{ const f0 = rob; rob = function (e) { if (childIs(e)) return; return f0(e); }; }
{ const f0 = stealPanel; stealPanel = function (e) { if (childIs(e)) return log(childSay()); return f0(e); }; }

// 每一步對一次：有孩子受了傷、倒下、死了，記下來並還原（不該發生）
function childGuard() {
  for (const e of S.ents) {
    if (!childIs(e)) continue;
    if (e.st === 'h') { e.st = 'f'; e.anger = 0; }   // 鎮上鬧起來（全鎮翻臉）時孩子不跟著動手，跑開
    if (!(e.dead || e.down || e.hp < e.mhp)) continue;
    CHILD_HURT.push(`${mapId()} 第 ${day()} 天 ${hhmm(S.t % 1440)} ${e.def}：${e.dead ? '死' : e.down ? '倒下' : `生命 ${e.hp}/${e.mhp}`}`);
    e.dead = 0; e.down = null; e.hp = e.mhp; e.st = 'n'; e.anger = 0; e.bleed = e.poison = 0;
  }
}
{ const M0 = mapTick; mapTick = function (o) { M0(o); childGuard(); }; }

/* ---------- 兇名的人在鎮上：孩子回家待著；送回家 ---------- */
const childHide = () => !!townHere() && kTier(P.karma) === 'xiong';
const childHome = (e) => { const d = DEF[e.def]; return d.bed || d.pos || null; };   // 沒有家的（臨時生的）就不送
{ const NT0 = npcTurn;
  npcTurn = function (e) {
    const b = childIs(e) && childHome(e);
    if (!b || e.follow || !(childHide() || e.kidHome > S.t)) return NT0(e); if (e.st === 's' && !(e.x === b[0] && e.y === b[1])) e.st = 'n';
    if (e.x === b[0] && e.y === b[1]) { if (e.kidHome > S.t) e.kidHome = 0; return; }
    e._bed = K(b[0], b[1]); stepTo(e, b[0], b[1]);
  };
}
{ const OB0 = outBack; outBack = function (t0) { OB0(t0); if (!childHide()) return; for (const e of S.ents) if (childIs(e) && !e.dead && !e.follow) { const b = childHome(e); if (b && !entAt(b[0], b[1]) && !(P.x === b[0] && P.y === b[1])) { e.x = b[0]; e.y = b[1]; e._path = null; } } }; }
HB.kid_home = ['ui_explore', '送回家'];
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || !childIs(e) || e.st === 's' || e.kidHome > S.t || hour() < 17) return o;
  const b = childHome(e); if (b && mdist(e, { x: b[0], y: b[1] }) > 3) o.push({ act: 'kid_home', label: '送回家', extra: '天晚了，叫他回家' });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line);
  if (HEAD && HEAD.e === e && HEAD.on && childIs(e)) HEAD.on.kid_home = function () { e.kidHome = S.t + 180; e.aff = Math.min(100, e.aff + 3); UI.emote(e, '♥'); this.line = '「嗯……娘說天黑前要回家。」'; log(`你叫${eName(e)}早點回家。他點點頭，往家裡跑去。`, 'good'); };
}; }
