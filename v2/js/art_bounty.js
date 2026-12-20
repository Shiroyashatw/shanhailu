'use strict';
/* 第 43 批 3C 懸賞的圖：信物兩種（人：腰牌；獸：獸牙）、眼下那一列的懸賞令小圖、對象頭上的懸賞令記號（走近了才畫，bounty.js 叫 btMark）。 */
const BT_ICP = { o: '#1a1410', b: '#8a5c34', y: '#d9b45a', r: '#c8402c', W: '#f4ecd8', g: '#b0a890', w: '#efe3bf' };
const BT_ICONS = {
  bt_pai: ['......oooo......', '.....o....o.....', '.....o....o.....', '...oooooooooo...', '..obbbbbbbbbbo..', '..obyyyyyyyybo..', '..obybbbbbbybo..', '..obybyyyybybo..',
    '..obybbbbbbybo..', '..obybyyyybybo..', '..obybbbbbbybo..', '..obyyyyyyyybo..', '..obbbbbbbbbbo..', '...oooooooooo...', '......orro......', '.......rr.......'],
  bt_ya: ['................', '.oooooooooooooo.', '.orrrrrrrrrrrro.', '.oooooWWooooooo.', '.....oWWo.......', '.....oWWWo......', '.....oWWWo......', '......oWWWo.....',
    '......oWWWo.....', '.......oWWWo....', '.......oWWgo....', '........oWgo....', '........oggo....', '.........oo.....', '................', '................']
};
{ const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => (BT_ICONS[id] ? { rows: BT_ICONS[id], palette: Object.assign({}, BT_ICP), size: 16 } : RAW0(id));
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!BT_ICONS[id] || HAS0(id); }
ICOURL.set('bt_ic', qbIco('bounty'));   // 眼下那一列：懸賞令
// 對象頭上的懸賞令（6×8 的紙，紅色人頭）：x、y 是畫面上的左上角
function btMark(g, x, y) {
  R(g, '#1a1410', x - 1, y - 1, 8, 10);
  R(g, '#efe3bf', x, y, 6, 8);
  R(g, '#c8402c', x + 2, y + 1, 2, 2); R(g, '#c8402c', x + 1, y + 3, 4, 2);
  R(g, '#3d4652', x + 1, y + 6, 4, 1);
}
