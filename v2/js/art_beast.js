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
  defObj(O.TRACK, 16, 16, 2, 1, XGD.TRACK);
  // 破棚：兩根歪柱子撐一片破草蓆，底下草墊、酒罐；寬兩格（右邊那格放 O.WIDE）
  defObj(O.SHED, 32, 28, 1, 1, CCD.SHED);
  OBJSPR[O.SHED].ox = 0;
  if (SEASON === 3) for (const id of [O.TRACK, O.SHED]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
