'use strict';
/* 第 39 批 9B 勢力差事與事件的畫：差事牌、差事的記號、事件的擺設（物件 7050–7079）。規則在 facq.js、face.js，內容在 facq_base.js。
 * 畫法照 art.js（俯視、16×16、左上受光、外框 OUT、不畫屋頂）。 */
Object.assign(O, { FQ_BOARD: 7050, FQ_MARK: 7051, FE_PROP: 7052, FE_GLOW: 7053 });
(function () {
  const d = (id, n, b, l, t) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; };
  d(O.FQ_BOARD, '差事牌', 1, 0, '');
  d(O.FQ_MARK, '差事的地方', 1, 0, '');
  d(O.FE_PROP, '擺設', 1, 0, '');
  d(O.FE_GLOW, '火光', 1, 2.6, '');
})();
// 差事牌的樣子：0 破曉、1 天星、2 黑水，各 ×2（有沒看過的新差事）；記號 FQ_MARK 的樣子照 FQ_MARK_V
const FQ_BOARD_V = { dawn: 0, star: 1, hs: 2 };
// 其餘各家（9C 的 FDS_SET 有的）一律同一種板子：板頂這家的色帶、板上貼這家的徽。fqFac 的代號跟 FDS 不同的，自己設別名（FQ_BOARD_V.hst = FQ_BOARD_V.hs）
const FQ_BOARD_X = Object.keys(FDS_SET).filter(f => f !== 'heishui' && !(f in FQ_BOARD_V));
FQ_BOARD_X.forEach((f, i) => { FQ_BOARD_V[f] = 3 + i; }); FQ_BOARD_V.heishui = FQ_BOARD_V.hs;
const FQ_MARK_V = { post: 0, stall: 1, door: 2, hurt: 3, tea: 4, lamp: 5, sacks: 6, stake: 7 };
const FE_PROP_V = { dummy: 0, tent: 1, wagon: 2, crate: 3, mat: 4, cargo: 5, rack: 6, pot: 7 };
const FE_GLOW_V = { fire: 0, lamp: 1 };
(function buildFqSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); };
  // 差事牌：兩根樁撐一塊橫板，頂上一條這家的色帶；板上貼兩張單，有新的插一面小旗
  const COL = [['#f2b04a', '#a8701e'], ['#7fb6f0', '#3a6ea8'], ['#5a8a90', '#24343c']];
  defObj(O.FQ_BOARD, 16, 22, 6 + FQ_BOARD_X.length * 2, 1, XGD.FQ_BOARD);
  // 差事的地方：每一種一個認得出的小東西
  defObj(O.FQ_MARK, 16, 22, 8, 2, XGD.FQ_MARK);
  // 事件的擺設
  defObj(O.FE_PROP, 16, 24, 8, 1, XGD.FE_PROP);
  // 會亮的：著火的貨堆（兩格火）、鬼市掛的燈
  defObj(O.FE_GLOW, 16, 24, 2, 2, XGD.FE_GLOW);
})();
