'use strict';
/* 第 52 批 情緣的共用入口（主代理）。規則與分工在 docs/specs/batch52/b52_M_common.md。
 * 這一檔只有：誰是對象、情有幾分、現在跟誰到哪一步、存檔欄位、給別項掛的鉤子。玩法各在各的檔：
 *   love_play.js（M1：送禮、聊天、邀約、表白、分開、畫面）、love_who.js／love_who2.js（M1、M2：對象的資料）、
 *   wed.js（M3：提親、訂親、成親那一天）、wed_life.js（M4：婚後）。
 * 存檔（用到才建，舊存檔沒有＝誰都還沒開始）：
 *   S.ly = { h: { 代號: { n 本名, p 情（0–1000，每 100 一顆心）, …各項自己加的欄位（用自己的字首） } },
 *            cur 現在的對象（沒有是 null）, st 0 沒有｜1 交往｜2 訂親｜3 成親, since 到這一步的那天,
 *            ex: { 代號: 分開那天 }, cool 幾號以前不能再跟人交往 }
 * 只有 LY_WHO 表上的人是對象；一律成年（childOk）、本名對得上（換了人就不算）。開關：window.LY_OFF。 */
const LY = {
  HEART: 100, MAX: 10,
  // 情的上限（心）：沒在一起、交往、訂親、成親；你已經有對象時，別人最多到 OTHER 顆
  CAP: [6, 8, 8, 10], OTHER: 5,
  // 分開以後幾天不能再跟人交往
  COOL: 30
};
// 代號 → 這個人的資料。欄位照 b52_M_common.md「對象的資料」；各檔用 Object.assign(LY_WHO, { … }) 加
const LY_WHO = {};
// 給別項掛：stage(def, 新的一步, 舊的一步, why)、add(def, 加了多少, 現在多少, why)
const LY_HOOKS = { stage: [], add: [] };

const lyOff = () => !!window.LY_OFF;
const lyS = () => S.ly || (S.ly = { h: {}, cur: null, st: 0, since: 0, ex: {}, cool: 0 });
// 是不是對象：表上有、成年、還是同一個人、沒有被他斷了來往（lypX，love_play.js 在你對他動手、下藥時記的）
const lyIs = (def) => !lyOff() && !!LY_WHO[def] && !!DEF[def] && DEF[def].n === LY_WHO[def].n && childOk(def) && !(S.ly && S.ly.h[def] && S.ly.h[def].lypX);
// 這個人的那一筆（會建）；只想讀就用 lyPts、lyHearts
function lyRec(def) { const h = lyS().h; return h[def] && h[def].n === LY_WHO[def].n ? h[def] : (h[def] = { n: LY_WHO[def].n, p: 0 }); }
const lyPts = (def) => (S.ly && S.ly.h[def] && lyIs(def) && S.ly.h[def].n === LY_WHO[def].n ? S.ly.h[def].p : 0);
const lyHearts = (def) => Math.floor(lyPts(def) / LY.HEART);
// 現在的對象（代號）與到哪一步
const lyCur = () => (S.ly && S.ly.cur && lyIs(S.ly.cur) ? S.ly.cur : null);
const lyStage = (def) => (def && lyCur() === def ? S.ly.st : 0);
const lySpouse = () => (lyCur() && S.ly.st === 3 ? S.ly.cur : null);
// 這個人現在最多幾分情
const lyCap = (def) => (lyCur() && lyCur() !== def ? LY.OTHER : LY.CAP[lyStage(def)]) * LY.HEART;
// 加減情：回實際變了多少。超過上限的不算、不會低於 0
function lyAdd(def, n, why) {
  if (!lyIs(def) || !n) return 0;
  const r = lyRec(def), p0 = r.p; r.p = Math.max(0, Math.min(Math.max(p0, lyCap(def)), p0 + n));
  const dn = r.p - p0; if (dn) for (const f of LY_HOOKS.add) f(def, dn, r.p, why);
  return dn;
}
// 換一步：st 0 分開（記進 ex、開始冷卻）、1 交往、2 訂親、3 成親。已經有別的對象時不能直接換人，回 false
function lySet(def, st, why) {
  if (!lyIs(def)) return false;
  const s = lyS(), old = lyStage(def);
  if (st > 0 && s.cur && s.cur !== def && lyIs(s.cur)) return false;
  if (st > 0) { lyRec(def); s.cur = def; s.st = st; s.since = day(); }
  else if (s.cur === def) { s.cur = null; s.st = 0; s.since = day(); s.ex[def] = day(); s.cool = day() + LY.COOL; }
  if (old !== st) for (const f of LY_HOOKS.stage) f(def, st, old, why);
  return true;
}
// 能不能開始跟人交往（冷卻過了、沒有別的對象）
const lyFree = () => !lyCur() && !(S.ly && S.ly.cool > day());
// 這張圖上的那個人（不在這張圖回 undefined）
const lyEnt = (def) => S.ents.find(e => e.k === 'npc' && e.def === def && !e.dead);
