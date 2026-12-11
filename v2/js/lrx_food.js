'use strict';
/* 第 36 批 VH 四家據點門裡才有的吃食：每樣有一點好處、也有一點代價（用現成欄位：疲累加、寒意加）。
 * 百獸窟 獸血糕（鐵嫂餵崽的，補血但腥、犯睏）、蠱巢 百蟲釀（苗婆的蟲酒，解毒解乏但發冷）、殃宅 撤供米糕（供過一夜的白糕，睡得沉但發冷）、
 * 窮奇洞 窮奇燒（已有）加一道大鍋肉（肉＋窮奇燒，用行灶鍋煮；鐵鍋的手藝，醉七的酒窖也賣）。
 * 去處：吃；門裡的店賣、列進特產（帶到別處賣得貴）；獸血糕、百蟲釀是心事的回禮。 */
Object.assign(ITEMS, {
  lrx_xuegao: { n: '獸血糕', t: 'food', v: 6, w: 1, ic: 'lrx_xuegao', sat: 28, heal: 12, fat: 6, desc: '鐵嫂拿獸血拌粟米蒸的糕，本來是餵崽的。補血，吃完一嘴腥、犯睏。生命 +12、疲累 +6。' },
  lrx_gc_jiu: { n: '百蟲釀', t: 'food', v: 14, w: 1, ic: 'lrx_gc_jiu', sat: 4, cure: 1, fat: -8, cold: 12, desc: '苗婆埋足一年的蟲酒，罈底沉著蟲殼。解毒、解乏，喝了從骨頭裡發冷。寒意 +12。' },
  lrx_yz_gao: { n: '撤供米糕', t: 'food', v: 5, w: 1, ic: 'lrx_yz_gao', sat: 30, anshen: 1, cold: 8, desc: '殃宅牌位前供過一夜的白米糕，天亮撤下來。吃了睡得沉，就是身上發冷。寒意 +8。' }
});
for (const id of ['lrx_xuegao', 'lrx_gc_jiu', 'lrx_yz_gao']) { const I = ITEMS[id]; SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: 'mat', desc: I.desc }; }
// 大鍋肉：肉（一般的肉或異獸肉）＋窮奇燒，用鍋煮；料對了自己試得出來
CK.peng.mats.qq3_wine = CK.peng.mats.qq3_wine || [['nuan', 2]];
ckDish(['r_lrx_dagou', '大鍋肉', '鍋', { main: null, min: 0, method: 'zhu', mats: {}, anyOf: [CK_MEAT, ['qq3_wine']], src: CK_SELF },
  { sat: 55, heal: 15, cold: -15, v: 10, desc: '窮奇洞鐵鍋的大鍋肉：大塊肉下窮奇燒燉 3 小時，油汪汪的。吃一碗頂一天。' }]);

/* ---------- 店與特產 ---------- */
SHOPS.bs3_sell.stock.push(['lrx_xuegao', 4, 8]);
SHOPS.gc_sell.stock.push(['lrx_gc_jiu', 3, 18]);
SHOPS.yzh_yao.stock.push(['lrx_yz_gao', 4, 7]);
SHOPS.qq3_jiu.stock.push(['r_lrx_dagou', 3, 12]);
MAPS.baishou.spec.push('lrx_xuegao'); MAPS.guchao.spec.push('lrx_gc_jiu'); MAPS.yangzhai.spec.push('lrx_yz_gao'); MAPS.qiongqi.spec.push('r_lrx_dagou');

/* ---------- 圖示（16×16；大鍋肉另有 8×8 的菜圖） ---------- */
const LRX_ICON = {
  // 獸血糕：暗紅的方糕，切面帶粟米的黃點，墊一片葉子
  lrx_xuegao: [['................', '................', '................', '................', '....oooooooo....', '...oRRRRRRRRo...', '..oRrRRRRrRRRo..', '..oRRRyRRRRyRo..', '..orRRRRyRRRro..',
    '..oRRyRRRRRRRo..', '..orrrrrrrrrro..', '.LLoooooooooLL..', 'LLLLLLLLLLLLLLL.', '.LLLLLLLLLLLLL..', '................', '................'], { R: '#7a1e1a', r: '#4e1210', y: '#d8b050', L: '#5a7a3a' }],
  // 百蟲釀：矮胖的紫黑陶罈，罈口塞著瘴艾，罈身爬著一條蟲
  lrx_gc_jiu: [['................', '......gGg.......', '.....gGgGg......', '......nnn.......', '.....nBBBn......', '....nBBBBBn.....', '...nBBbBBBBn....', '..nBBBBBBBbBn...', '..nBByyBBBBBn...',
    '..nByBBybBBBn...', '..nBBBBBByBBn...', '...nBBbBBBBn....', '....nBBBBBn.....', '.....nnnnn......', '................', '................'], { B: '#4a2a4e', b: '#6a3a6a', y: '#c8d070', g: '#6a8a4a', G: '#9ab870', n: '#1a1018' }],
  // 撤供米糕：白瓷盤上疊三塊白糕，頂上點一粒紅
  lrx_yz_gao: [['................', '................', '................', '.......rr.......', '......WWWW......', '.....WwWWwW.....', '.....wwwwww.....', '....WWWWWWWW....', '....WwWWWWwW....',
    '....wwwwwwww....', '...WWWWWWWWWW...', '...wwwwwwwwww...', '.ppppppppppppp..', '..PPPPPPPPPPP...', '................', '................'], { W: '#f3ecdb', w: '#c8c0ae', r: '#b5382c', p: '#d8dce4', P: '#8a909a' }],
  // 大鍋肉：黑鐵大鍋，兩邊耳朵，鍋裡油汪汪的大塊肉
  r_lrx_dagou: [['................', '....w....w......', '.....w....w.....', '................', '..oooooooooooo..', '.oMmMMmMMmMMmMo.', 'kkoMMmyMMMmMMokk', 'k.oKKKKKKKKKKo.k', '..oKKkKKKKkKKo..',
    '..oKKKKKKKKKKo..', '...oKKkKKKKKo...', '....oKKKKKKo....', '.....oooooo.....', '................', '................', '................'], { M: '#8a4a2a', m: '#c07040', y: '#e8c050', K: '#2a2a2e', k: '#4a4a50', w: '#d8d8d8' }]
};
for (const id in LRX_ICON) ICON_FIX[id] = () => fixPX(LRX_ICON[id][0], Object.assign({ o: '#0d0c0a' }, LRX_ICON[id][1]));
ICONS.lrx_dagou = [['........', '..w..w..', '.oooooo.', 'oMmyMmMo', 'koKKKKok', '.oKkKKo.', '..oooo..', '........'], { M: '#8a4a2a', m: '#c07040', y: '#e8c050', K: '#2a2a2e', k: '#4a4a50', w: '#d8d8d8' }];
