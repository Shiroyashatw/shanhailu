'use strict';
/* 第 43 批 3C 懸賞的圖：信物兩種（人：腰牌；獸：獸牙）、眼下那一列的懸賞令小圖、對象頭上的懸賞令記號（走近了才畫，bounty.js 叫 btMark）。 */
const BT_ICP = { o: OUT, d: '#6e4230', b: '#a66c3e', B: '#d2985a', y: '#f0b436', Y: '#ffe06a', r: '#e04444', R: '#ff7e64', q: '#98263c', W: '#fdf6e0', w: '#ecdfbe', g: '#ae9880' };
const BT_ICONS = {
  bt_pai: ['......oooo......', '.....orrqo......', '.....orooqo.....', '...ooorooqooo...', '..oBBBBBBBBBbo..', '.oBBbbbbbbbbbdo.', '.oBbyyyyyyyybdo.', '.oBbyboooobybdo.',
    '.oBbybbYYbbybdo.', '.oBbybYyyybybdo.', '.oBbybbyybbybdo.', '.oBbyyyyyyyybdo.', '.oBbbbbbbbbbddo.', '..obddddddddoo..', '...ooorRqooo....', '......orqo......'],
  bt_ya: ['................', '..oo........oo..', '.oRro......orqo.', '..oRro....orqo..', '...oRrooooRqo...', '....oorRRqoo....', '....oyYYyyyo....', '....oYyyyydo....',
    '....oWWWwwgo....', '....oWWWwwgo....', '.....oWWwwgo....', '.....oWWwgo.....', '......oWwgo.....', '......oWwo......', '.......oo.......', '................']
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
