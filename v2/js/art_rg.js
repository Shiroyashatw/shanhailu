'use strict';
/* V2-RG 互動輪盤的圖示（16×16，畫法與色盤照舊版 SHL_ICONS）：最常見的動作各一張輪廓好認的圖，同一圈裡不重複。
 * 接在 SHL_ICONS.raw 上（照 art_wildx.js），HB 的圖示改指過來；沒列的照舊。 */
const RG_PAL = { '0': '#0d0c0a', '1': '#2b2723', '2': '#4b4640', '3': '#736d64', '4': '#9c958a', '5': '#c6bfb1', w: '#d8cfbd', W: '#f3ecdb',
  d: '#6e2018', r: '#b5382c', R: '#dc6350', o: '#7d5f24', y: '#c9a24a', Y: '#ecd684', n: '#40291a', b: '#75502f', B: '#a57a4a', t: '#cfa878',
  v: '#3b2a4a', p: '#6d4c80', P: '#a384bc', u: '#2a3944', z: '#3f5866', s: '#587888', S: '#8fb0bc', x: '#8a5a3e', h: '#c08f6a', H: '#e0b48c', k: '#f2a6b0' };
const RG_ICONS = {
  // 買賣：一桿秤，兩邊秤盤
  rg_trade: [
    '.......00.......', '......0YY0......', '.000000yo000000.', '0YYYYYYyyyyyyyo0', '.000000yo000000.', '...4...yo...4...', '..4.4..yo..4.4..', '.4...4.yo.4...4.',
    '0YYYYY0yo0YYYYY0', '.0yyo0.yo.0yyo0.', '..000..yo..000..', '.......yo.......', '.....0yyyo0.....', '....0YYyyyo0....', '...0000000000...', '................'],
  // 鑑定：放大鏡
  rg_ident: [
    '................', '....00000.......', '...0yyyyy0......', '..0yWSSSsy0.....', '.0yWSSSSssy0....', '.0ySSSSSssy0....', '.0ySSSSsssy0....', '.0ySSSsssso0....',
    '..0yssssso0.....', '...0yoooo00.....', '....00000Bb0....', '.........0Bbn0..', '..........0Bbn0.', '...........0Bbn0', '............0nn0', '.............00.'],
  // 請教：翻開的書，紅書籤
  rg_ask: [
    '................', '................', '................', '.00000....00000.', '0WWWWW0000wwwww0', '0W333WW00ww333w0', '0WWWWWW00wwwwww0', '0W3333W00w3333w0',
    '0WWWWWW00wwwwww0', '0W333WW00ww33ww0', '0WWWWWW00wwwwww0', '0WWWWW0000wwwww0', '0BBBBBB00bbbbbb0', '.000000rr000000.', '.......0r0......', '........0.......'],
  // 打聽：藍色泡泡裡一個問號
  rg_q: [
    '................', '...00000000.....', '..0SSSSSSSs0....', '.0SsszYYYYzz0...', '.0szYYzzYYzz0...', '.0szzzzYYzzz0...', '.0szzzYYzzzz0...', '.0szzzzzzzzz0...',
    '.0szzzYYzzzz0...', '..0zzzzzzzz0....', '...0z0000000....', '...0z0..........', '..0z0...........', '..00............', '................', '................'],
  // 人情：兩顆心
  rg_ties: [
    '................', '.00..00.........', '0RR00rr0........', '0RRrrrrd0.......', '0Rrrrrrd0.......', '.0rrrrd000..00..', '..0rrd0kk00kk0..', '...0d0kWkkkkkr0.',
    '....0.0kkkkkkr0.', '......0kkkkkr0..', '.......0kkkr0...', '........0kr0....', '.........00.....', '................', '................', '................'],
  // 偷：一隻手伸向錢袋
  rg_steal: [
    '................', '................', '..........00....', '.........0yy0...', '..........00....', '.........0BB0...', '........0BBbb0..', '.......0BBbbbn0.',
    '0000...0BbbYbn0.', 'pv0H000BbbYYbnn0', 'pv0hHHHHHH0bbnn0', 'pv0hhx00000bnnn0', 'pv0hhhhhhH0nnn0.', 'pv0xxxxxx00000..', '..000000........', '................'],
  // 住宿：一張床，枕頭與藍被
  rg_room: [
    '................', '................', '................', '.00.............', '0BB0............', '0Bb0............', '0Bb0............', '0Bb0.000........',
    '0Bb00WWW00000000', '0Bb0WWWwSSSSSSs0', '0Bb0wwwwsssssss0', '0Bbz00000zzzzzz0', '0BbBBBBBBBBBBBb0', '0bnnnnnnnnnnnnn0', '0n0..........0n0', '000..........000'],
  // 塞錢：掌心托著一枚金錢
  rg_bribe: [
    '................', '................', '.....000000.....', '....0YYYYyy0....', '...0YYYyyyyo0...', '...0YYy11yyo0...', '...0Yyy11yoo0...', '...0yyyyyooo0...',
    '.00.0yyyooo0.00.', '0HH0.000000.0HH0', '0hHHHHHHHHHHHHh0', '0hhhhhhhhhhhhhx0', '0xhhhhhhhhhhhxx0', '.0xxhhhhhhhxxx0.', '..00000000000...', '................'],
  // 返回：往回彎的箭頭
  rg_back: [
    '................', '................', '....0...........', '...0W0..........', '..0WW00000000...', '.0WWWWWWWWWW00..', '0WWWWWWWWWWWW50.', '.0WWW00000005W0.',
    '..0W0.......0550', '...0.........050', '.............050', '............0550', '..000000000055W0', '..0555555555550.', '..00000000000...', '................']
};
// 動作 → 圖示：最常見的各一張專屬圖；買路錢、要回之類的冷門動作照舊
const RG_HB = { trade: 'rg_trade', ident: 'rg_ident', tc_ask: 'rg_ask', tc_q: 'rg_q', ties: 'rg_ties', steal: 'rg_steal', room: 'rg_room', lodge: 'rg_room', ty_lodge: 'rg_room',
  bribe: 'rg_bribe', tx_bribe: 'rg_bribe', evg_bribe: 'rg_bribe', jy_bribe: 'rg_bribe', zg_bribe: 'rg_bribe', sk_bribe: 'rg_bribe', back: 'rg_back', ring_back: 'rg_back', nap: 'ui_fat' };
if (typeof SHL_ICONS !== 'undefined') {
  const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => RG_ICONS[id] ? { rows: RG_ICONS[id].slice(), palette: Object.assign({}, RG_PAL), size: 16 } : RAW0(id);
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!RG_ICONS[id] || HAS0(id);
  for (const k in RG_HB) if (HB[k]) HB[k][0] = RG_HB[k];
}
