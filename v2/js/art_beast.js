'use strict';
/* V2-L 野外敵人的畫，與窩旁的地圖物件（獸跡、破棚）。
 * 野獸是側身像、朝右，左右靠翻轉（同 art.js 的狼）；人形敵人用 charSprite 的人物畫法。 */
Object.assign(O, { TRACK: 86, SHED: 87 });
ODEF[O.TRACK] = { n: '獸跡', b: true, s: false, l: 0, t: '' };
ODEF[O.SHED] = { n: '破棚', b: true, s: false, l: 0, t: '幾根木頭撐起一片破草蓆，底下鋪著發黑的草墊和一只空酒罐。有人在這裡過夜。' };

// 字母照 charSprite 的野獸色盤：o 外框、a 毛、A 暗毛、e 眼、w 白（獠牙）、p 粉（鼻）、r 紅（鬃）、y 黃、g／G／l 綠
Object.assign(BEAST, {
  boar: [
    '................', '................', '................', '................', '................',
    '....A.A.A.A.....',
    '..ooAAAAAAAoo...',
    '.oAAaaaaaaaAAoo.',
    'oAaaaaaaaaaaaaAo',
    'oaaaaaaaaaaaaeao',
    'oaaaaaaaaaaaaaap',
    'oaaaaaaaaaaaaowo',
    '.oaaaaaaaaaaoo..',
    '..oAAAAAAAAAo...',
    '..oaoao..oaoao..',
    '..oo.oo..oo.oo..'
  ],
  // 赤鬃異豬：比山豬高大一號，背上一路紅鬃，獠牙更長
  redboar: [
    '................', '................',
    '...ooorrrro.....',
    '..orrrrrrrrro.o.',
    '.orrAAAAAArrroAo',
    'oAAaaaaaaaaArrao',
    'oaaaaaaaaaaaaeao',
    'oaaaaaaaaaaaaaao',
    'oaaaaaaaaaaaaaAp',
    'oaaaaaaaaaaaaowp',
    'oaaaaaaaaaaaowwo',
    'oaaaaaaaaaaaoo..',
    '.oAAAAAAAAAAAo..',
    '.oaaoao..oaaoao.',
    '.oaaoao..oaaoao.',
    '.ooo.oo..ooo.oo.'
  ],
  // 毒蟲：伏在地上的大蜈蚣，一節一節、黃斑、紅腳，頭上觸鬚和毒顎
  bug: [
    '................', '................', '................', '................', '................', '................', '................',
    '............o..o',
    '.............oo.',
    '...ooooooooooayo',
    '..oayaAayaAayaao',
    '.oaaaAaaaAaaaAro',
    '.oAAAAAAAAAAAAo.',
    '..r.r.r.r.r.r...',
    '.r.r.r.r.r.r.r..',
    '................'
  ]
});

function buildBeastSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); R(g, 'rgba(20,16,30,.2)', x + 1, y + 2, w - 2, 1); };
  // 獸跡：被踩爛的一叢枯草，枝上掛著一撮毛，前面一串爪印
  defObj(O.TRACK, 16, 16, 2, 1, (g, v) => {
    const fur = v ? '#7a5a44' : '#8e8c9a', grass = SEASON === 3 ? ['#6c6a5c', '#8a8676'] : SEASON === 2 ? ['#7a6a3a', '#9a8a4a'] : ['#4a6a34', '#5f8240'];
    shadow(g, 2, 9, 12);
    for (let i = 0; i < 7; i++) { const x = 3 + i * 1.6 | 0, h = 3 + (h2(i, v, 88) * 4 | 0), lean = i < 3 ? -1 : i > 4 ? 1 : 0; for (let y = 0; y < h; y++) R(g, y > h - 2 ? grass[1] : grass[0], x + (y > 1 ? lean : 0), 9 - y, 1, 1); }
    R(g, '#5a4434', 2, 9, 12, 1); R(g, '#6e5440', 4, 8, 7, 1);   // 刨開的土
    R(g, OUT, 9, 4, 3, 2); R(g, fur, 9, 4, 3, 1); R(g, shade(fur, 1.2), 10, 4, 1, 1);   // 掛在枝上的毛
    for (const [x, y] of [[2, 12], [6, 14], [10, 12], [13, 14]]) { R(g, '#3e3028', x, y, 2, 1); R(g, '#3e3028', x, y - 1, 1, 1); R(g, '#3e3028', x + 1, y - 1, 1, 1); }
  });
  // 破棚：兩根歪柱子撐一片破草蓆，底下草墊、酒罐；寬兩格（右邊那格放 O.WIDE）
  defObj(O.SHED, 32, 28, 1, 1, (g) => {
    shadow(g, 1, 25, 30);
    R(g, '#4a3a28', 3, 20, 24, 5); R(g, '#6a5a3a', 4, 21, 22, 3); for (let x = 5; x < 26; x += 3) R(g, '#7e6c48', x, 21, 1, 3);   // 草墊
    R(g, OUT, 20, 18, 4, 6); R(g, '#7a8a8a', 21, 19, 2, 4); R(g, '#a8b4b4', 21, 19, 1, 1);   // 酒罐
    for (const [x, t] of [[2, 6], [27, 2]]) { R(g, OUT, x, t, 3, 25 - t); R(g, '#7d5231', x + 1, t + 1, 1, 23 - t); }   // 柱子（左高右低）
    for (let x = 0; x < 32; x++) {   // 斜的草蓆頂，破了幾個洞、邊上垂著草
      const y0 = 3 + Math.round(x * .18), hole = (x > 9 && x < 12) || (x > 20 && x < 22);
      for (let y = y0; y < y0 + 5; y++) { if (hole && y > y0 + 1) continue; R(g, y === y0 ? '#c9b78a' : (x + y) % 3 ? '#a8966a' : '#8a7a52', x, y, 1, 1); }
      R(g, OUT, x, y0 - 1, 1, 1); if (h2(x, 1, 87) > .55) R(g, '#8a7a52', x, y0 + 5, 1, 1 + (h2(x, 2, 87) * 3 | 0));
    }
    R(g, '#5a3a3a', 6, 9, 5, 8); R(g, '#7a4a44', 6, 9, 2, 8); R(g, '#5a3a3a', 7, 17, 2, 2);   // 掛著的破布
  });
  OBJSPR[O.SHED].ox = 0;
  if (SEASON === 3) for (const id of [O.TRACK, O.SHED]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
