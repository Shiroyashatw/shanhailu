'use strict';
/* V2-RE 鎮外治安與新手難度。數字都在 SAFE：
 *   安全帶     有鎮的圖（灰窯原、官道）鎮門外 R 格內不放流寇營、獸巢，路上的事（商隊遇劫等帶敵人的）不擺在這裡；野外的窩本來就不在裡面（beast.js 把岔口逃兵窩挪走了）。
 *              開局前 EARLY_DAYS 天，流寇營離南門 EARLY_R 格內都不生。
 *   巡邏       差役（people.js 的巡路差役兩名，也包括南門站崗的）看到 FIGHT_R 格內、離他該在的地方 LEASH 格內的野外敵人，就上前打；被打的回手打他。
 *              通緝的規矩照 law.js guardTurn 先跑，他忙著抓你時不管野獸。
 *   獸潮       第一次最早第 TIDE_FIRST 天（舊版第 3–4 天），之後照舊。
 *   古窯       第 DUN_ELITE_FROM 層起才有菁英；火把燒 TORCH_H 小時（舊版 1）；沒光時看得見 DARK_SIGHT 格（舊版 1）。 */
const SAFE = { R: 15, EARLY_DAYS: 5, EARLY_R: 22, TIDE_FIRST: 10, FIGHT_R: 6, LEASH: 10, DUN_ELITE_FROM: 2, TORCH_H: 3, DARK_SIGHT: 2 };

// 這一格在不在某張圖（沒給＝現在這張）鎮門的安全帶裡；early：開局前幾天放寬到 EARLY_R
function safeAt(x, y, early, map) {
  const T = MAPS[map || mapId()].town; if (!T) return false;
  const r = early && day() <= SAFE.EARLY_DAYS ? SAFE.EARLY_R : SAFE.R;
  return T.gates.some(([gx, gy]) => (gx - x) ** 2 + (gy - y) ** 2 <= r * r);
}

/* ---------- 動態地點與路上的事（dyn.js，只在灰窯原） ---------- */
{ const S0 = dySlotOk; dySlotOk = function (i, kind) { const L = DY_SLOTS[i]; if ((kind === 'camp' || kind === 'den') && safeAt(L.x, L.y, kind === 'camp', 'wild')) return false; return S0(i, kind); }; }
{ const R0 = dyRoads; dyRoads = function () { const r = R0(); if (!r.safe) { for (const b of DY_BLOCKS) r[b] = r[b].filter(k => !safeAt(k % MW, (k / MW) | 0, false, 'wild')); r.safe = 1; } return r; }; }

/* ---------- 獸潮：第一次排在第 TIDE_FIRST 天以後 ---------- */
{ const T0 = tideDawn; tideDawn = function (d, say) { if (!S.tide) S.tide = { next: Math.max(SAFE.TIDE_FIRST, d + ri(1, 2)), start: 0, end: 0 }; return T0(d, say); }; }

/* ---------- 差役打野外的敵人 ---------- */
// 他現在該在哪（作息表的那一格）：離那裡 LEASH 格外的不追
const guardPost = (e) => { const a = anchorOf(DEF[e.def], hour()); return { x: a[1], y: a[2] }; };
function guardFight(e) {
  if (e.st === 's' || e.follow || !outdoors()) return false;
  const post = guardPost(e); let best = null, bd = 1e9;
  for (const m of S.ents) {
    if (m.dead || m.k !== 'mon' || m.dun) continue;
    // 鎮裡的野獸也打；有人喊（_fc，folk_see.js）就從遠處趕過來
    const d = mdist(m, e); if (d >= bd || (d > SAFE.FIGHT_R && !(e._fc > S.t))) continue;
    const t = inTown(m.x, m.y), far = t && e._fc > S.t; if ((t && !(wgfOn() && wgfWild(m))) || (!far && mdist(m, post) > SAFE.LEASH)) continue;
    if (far || (d <= SAFE.FIGHT_R && los(e.x, e.y, m.x, m.y))) { bd = d; best = m; }
  }
  if (!best) { e._foe = null; return false; }
  if (e._foe !== best.id) { e._foe = best.id; UI.emote(e, pick(['站住！', '畜生，往哪跑！', inTown(best.x, best.y) ? '都退開！' : '這裡是官道！'])); }
  if (bd === 1) attack(e, best); else stepTo(e, best.x, best.y);
  return true;
}
{ const G0 = guardTurn; guardTurn = function (e) { return G0(e) || guardFight(e); }; }
// 被差役纏上的敵人：貼身就回手打他（不然牠背著挨打還只顧追你）
{ const M0 = monTurn; monTurn = function (e) {
  if (!e.dun) { const g = S.ents.find(o => !o.dead && o.k === 'npc' && o._foe === e.id && mdist(o, e) === 1); if (g && !(e.aw && mdist(e, P) === 1)) { e._hp = e.hp; attack(e, g); return; } }
  return M0(e);
}; }

// 差役打死的野獸：屍首照樣留在路邊給你剝（skin.js 只給自己打死的留屍）
{ const K0 = killEnt; killEnt = function (e, by) {
  const r = K0(e, by);
  if (e.k === 'mon' && by && by.k === 'npc' && DEF[by.def].guard && peltOf(FOE[e.mon]) && typeof isCorpse === 'function') {
    e.cp = 1; if (!S.flags.skinTip) { S.flags.skinTip = 1; log('提示：撞上屍體兩下（或站在旁邊按 F）就能剝皮取肉。屍體放久了肉會臭，越快處理越好。', 'sys'); }
  }
  return r;
}; }

/* ---------- 古窯：火把、黑暗的說明 ---------- */
SHL_DATA.DUN_LIGHT.torch.steps = SAFE.TORCH_H * 60 / SHL_DATA.DUN_STEP.min;
SHL_DATA.DUN_STR.tip.dark = SHL_DATA.DUN_STR.tip.dark.replace('相鄰格', '身邊兩格');
