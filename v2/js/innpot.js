'use strict';
/* 第 37 批 7M：客棧櫃台上留一鍋湯。掌櫃睡了（或走開了），撞櫃台可以自己舀一碗、錢放桌上；價錢、飽食跟跟掌櫃買一樣（trade.js innSoup）。
 * 只在客棧（建築代號 *_inn、*_innb，或舊資料 type inn）的櫃台；櫃台對面站著人時照舊跟那人說話（game.js 撞櫃台）。 */
const innOfCell = (k) => { const b = ZN[k] >= 0 && BLD[ZN[k]]; return b && (/_innb?$/.test(b.id) || (SHL_DATA.BUILDINGS[b.id] || {}).type === 'inn') ? b : null; };
ODEF[O.COUNTER].use = function (x, y, k) {
  const b = innOfCell(k);
  if (!b) return log(isNight() ? '櫃台後面沒有人。店主大概睡了。' : ODEF[O.COUNTER].t);
  const f = SHL_DATA.TIME.SOUP.food, ok = P.gold >= INN.soup;
  UI.choice('櫃台', `掌櫃不在櫃台。灶上溫著一鍋湯，旁邊擺著收錢的碗：「一碗 ${INN.soup} 兩，自己舀。」`, [
    [ok ? `舀一碗，錢放碗裡（${INN.soup} 兩・飽食 +${f}）` : `舀一碗（要 ${INN.soup} 兩，不夠）`, ok ? () => {
      P.gold -= INN.soup; if (SHOPS[b.id]) S.cash[b.id] = shopCash(b.id) + INN.soup; P.sat = Math.min(100, P.sat + f);
      log(`你自己舀了碗熱湯，把 ${INN.soup} 兩放進碗裡。飽食 +${f}。`, 'good'); endTurn(30);
    } : null],
    ['不了']]);
};
// 提示列：客棧櫃台旁邊沒人顧時才寫（有人顧就是跟那人說話）
ODEF[O.COUNTER].hint = (k, x, y) => (innOfCell(k) && !DIRS.some(([dx, dy]) => { const e = entAt(x + dx, y + dy); return e && e.k === 'npc' && !e.dead; }) ? { how: '撞上去', act: '自己舀一碗熱湯', t: '', st: INN.soup + ' 兩', off: false } : null);
