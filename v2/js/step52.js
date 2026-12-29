'use strict';
/* V2-O3 單步尖峰（第 52 批）：一步裡重複做的畫面工夫只做一次。字首 wsp。 */

/* ---------- 一次過時間裡寫了好幾行日誌：訊息列到最後排一次（每排一次都要重算版面，清晨一步會寫七、八行） ---------- */
let WSP_N = 0, WSP_LOG = 0;
{ const L0 = UI.log; UI.log = function () { if (WSP_N) { WSP_LOG = 1; return; } return L0.apply(this, arguments); }; }
{ const P0 = passTime; passTime = function () {
  WSP_N++; try { return P0.apply(this, arguments); } finally { if (!--WSP_N && WSP_LOG) { WSP_LOG = 0; UI.log(); } }
}; }

/* ---------- 換日那一步（06:00）：四十幾件事全擠在一步，閒機也要三十幾毫秒，走路會頓一下 ----------
 * 一步一步走（passTime 2 分以內）走到換日：換日挪到後面一格畫面做（鎮民剛走完那一步，兩件不擠在一起），裡面互不相干、又最重的幾件再各拆一格，照原來的先後。
 * 跳過去的（睡覺、等待、換圖補過的日子）和直接叫 dawn 的照舊當場做完。長動作、存檔、換圖之前一定先做完，所以存檔裡不會少一天；剛好輪到自動存檔就等做完再存。
 * 測試（ACT_FAST）裡全部照舊在那一步做完（走一步就檢查結果的測試才對得上）；真的走法由 tests/step52.js 看著。 */
const WSP_Q = []; let WSP_ONE = 0, WSP_DAWN = 0, WSP_IN = 0, WSP_S = null, WSP_T = 0, WSP_SV = 0;
function wspPut(f) { WSP_S = S; WSP_Q.push(f); if (!WSP_T) WSP_T = setTimeout(wspNext, 16); }
function wspFlush(one) {
  if (S !== WSP_S || !S || S.over) WSP_Q.length = 0;   // 換了一局：上一局的不要了
  WSP_IN++;
  try { while (WSP_Q.length) { const f = WSP_Q.shift(); hookRun(f); if (!WSP_Q.length && f !== wspEnd) WSP_Q.push(wspEnd); if (one) break; } } finally { WSP_IN--; }
}
function wspEnd() { if (WSP_SV) { WSP_SV = 0; save(); } if (!WSP_N) UI.refresh(); }   // 最後一格：補存檔、更新畫面上的字
function wspNext() { WSP_T = 0; wspFlush(1); if (WSP_Q.length) WSP_T = setTimeout(wspNext, 16); }
const wspLate = (f) => function () { if (!WSP_DAWN) return f.apply(this, arguments); const a = arguments; wspPut(() => f.apply(null, a)); };
dynDawn = wspLate(dynDawn); stirDawn = wspLate(stirDawn); facDawn = wspLate(facDawn); evtDawn = wspLate(evtDawn);
yhoDawn = wspLate(yhoDawn); btDays = wspLate(btDays); graveDawn = wspLate(graveDawn); qbDaily = wspLate(qbDaily);
fqDaily = wspLate(fqDaily); yxDaily = wspLate(yxDaily); favorDawn = wspLate(favorDawn);
{ const D0 = dawn, run = (cut) => { WSP_DAWN = cut; try { return D0(); } finally { WSP_DAWN = 0; } };
  dawn = function () { if (!WSP_IN) wspFlush(); if (WSP_ONE) return wspPut(() => run(1)); return run(0); }; }
{ const P0 = passTime; passTime = function (mins) { const one = mins <= 2 && !P._away && !window.ACT_FAST; wspFlush(one); const o = WSP_ONE; WSP_ONE = one; try { return P0.apply(this, arguments); } finally { WSP_ONE = o; } }; }
{ const V0 = save; save = function () { if (WSP_Q.length && S === WSP_S && !WSP_DAWN) { if (WSP_N) { WSP_SV = 1; return; } if (!WSP_IN) wspFlush(); } return V0.apply(this, arguments); }; }
{ const G0 = gotoMap; gotoMap = function () { if (!WSP_IN) wspFlush(); return G0.apply(this, arguments); }; }
