'use strict';
/* V2-1B 手上的事用到的新工具小圖（照 art_anim.js TA_TOOL 的畫法：直立、握把 g、頭在上；taSpr 會轉向、描框）。 */
Object.assign(TA_TOOL, {
  broom: { g: [2, 5], rows: [   // 竹掃帚：掃地
    'SsSsS',
    'sSsSs',
    '.SsS.',
    '..b..',
    '..B..',
    '..b..',
    '..b..'] },
  pestle: { g: [1, 4], rows: [   // 藥杵：頭朝下搗
    'mMm',
    'mMm',
    '.B.',
    '.b.',
    '.b.'] },
  mortar: { g: [3, 0], rows: [   // 藥臼：另一手扶著
    'dmmmmmd',
    'dMkkkMd',
    '.dmmmd.',
    '..ddd..'] },
  staff: { g: [1, 6], rows: [   // 校場的棍：練武
    '.M.',
    'mMm',
    '.d.',
    '.B.',
    '.b.',
    '.B.',
    '.b.',
    '.b.',
    '.b.'] },
  rod: { g: [0, 9], rows: ['k', 'b', 'b', 'B', 'b', 'B', 'b', 'B', 'b', 'b', 'b'] },   // 釣竿
  fan: { g: [2, 4], rows: [   // 蒲扇
    '.SSS.',
    'SsSsS',
    '.sSs.',
    '..b..',
    '..b..'] },
  needle: { g: [0, 2], rows: ['M', 'm', 'd'] },
  cloth: { g: [2, 0], rows: ['SSSSS', 'SsSsS', 'SSSSS'] }   // 縫補時另一手拿著的布
});
