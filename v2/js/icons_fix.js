'use strict';
/* 物品圖示整理（第 31 批 PE）：認不出、用通用包裹替代、好幾樣共用同一張的物品，在這裡集中重畫。
 * 16×16，字母照舊版 SHL_ICONS 的調色盤（js/icons.js PAL；'.' 透明），光從左上來、外框用同色最深的那一階。
 * ICON_FIX[物品 id] = 格子列（可帶自己的色票覆蓋），或 (舊圖函式) => canvas（拿別的圖拼的）。
 * 包在 itemIcon16 最外層（排在所有包它的檔之後），所以背包、店、地上的掉落物（itemIcon 由它縮小）一起換。 */
const ICON_FIX = {
  // ---------- 藥草：照描述畫，看得出是植物 ----------
  // 車前草：長在車轍邊，貼地一叢寬葉（帶葉脈）、中間抽一根結籽的穗
  che_qian: ['.......kY.......', '......kyok......', '.......Yk.......', '......koyk......', '.......Yk.......', '......kyok......', '.......lk.......', '..kkk..lk..kkk..', '.kLLLk.lk.kLLLk.', '.kLlLlklkklLlLk.', '..kLlLlllLlLlk..', 'kkkkLlLlLlLkkkkk', 'kLLLLlLlLlLLLLlk', '.kllllkLklllllk.', '..kkkkkLkkkkkk..', '....bbbnbbb.....'],
  // 霜苓：下過霜才挖得到的塊根：褐色疙瘩、鬚根，上頭蒙一層霜
  shuang_ling: ['......kl........', '.......lk.......', '.......l........', '....nnnbnnn.....', '...nWSWBSWSn....', '..nBSbWBbSWbn...', '..nBbBbBWbBbn...', '.nBWbBSbbBSbbn..', '.nbBbbbBbbbbbn..', '.nbbSbbbbSbbnn..', '..nbbbbnbbbnn...', '...nnbbnbnnn....', '....n.nn..n.....', '...n...n...n....', '..n....n....n...', '.......n........'],
  // 骨茸：長在枯骨上的白茸：一截骨頭，上面冒一團一團白絨
  gu_rong: ['................', '.....W....W.....', '....WSW..WSW....', '...WWSWWWWSWW...', '..WSWWSWSWWSWW..', '...WSWWWWSWWa...', '....aSWaWWSa....', '..aa.aWa.aWa.aa.', '.awwaaaaaaaaawwa', 'awWwwwwwwwwwwwWa', 'awwWwwwwwwwwWwwa', '.awwaaaaaaaaawwa', '..aa........aa..', '................', '................', '................'],
  // 霧隱草：長在霧帶裡、跟霧一個顏色：細長灰青的葉，腰上纏一縷霧
  wu_yin: ['....z.......z...', '....sz.....zS...', '...zSz..z..sz...', '...zSz.zs.zSz...', '...zsz.zSzzs....', '....sz.zS.zs....', '.SSSSzSSSSzSSS..', 'S..SSSSzSSSSS.S.', '....zsz.sz.s....', '....zsz.sz.sz...', '.....szzszzsz...', '..z..zsszszs..z.', '..zs.zsszsszszs.', '...zszssssssz...', '....zzzzzzzz....', '................'],
  // 黃豆：一莢剝開，三顆豆
  soybean: ['................', '............kl..', '...........kl...', '.........kkLk...', '.......kkLLLk...', '.....kkLlyyLk...', '....kLlyYYoLk...', '...kLlyYoolk....', '..kLyYYooLk.....', '..klyyoolk......', '.kLyYoolkk......', '.klyyolk........', '.kLoolk.........', '.kllkk..........', '..kk............', '................'],
  // ---------- 獸材、雜貨 ----------
  // 機骨胚：照圖打的鐵骨架：兩截鐵骨用環節接起來，節上有穿筋的孔
  jigu: ['................', '..2222..........', '.24442..........', '.24.42..........', '.24442..........', '..2432..........', '...232..........', '....232...2222..', '.....232.24442..', '......23224.42..', '.......2224442..', '........22432...', '..........232...', '...........232..', '............22..', '................'],
  // 獸腦：粉色、一道道皺褶
  beast_brain: ['................', '................', '.....dddddd.....', '...ddRRrRRrdd...', '..dRRrRRrRRrrd..', '.dRrRRdRRrdRrrd.', '.dRRrdRRrrRdrrd.', '.drRRrRrdRRrdrd.', '.dRrdRRrRrdRrrd.', '.drRRrdRRrRrrrd.', '..drrRrrdrrrrd..', '...ddrrrrrrdd...', '.....dddddd.....', '......drrd......', '.......dd.......', '................'],
  // 帳冊：線裝的藍皮帳本，封面貼一條白籤、左邊有縫線
  ledger: ['................', '..uuuuuuuuuuuu..', '..uWsssssssssu..', '..usssWWWsssSu..', '..uWssW0WssssU..', '..ussW0WWssssu..', '..uWssW0WssssU..', '..ussWWWWssssu..', '..uWssW0WssssU..', '..usssWWWsssSu..', '..uWssssssssu...', '..ussssssssssu..', '..uWsssssssszu..', '..uuuuuuuuuuuu..', '...wwwwwwwwwww..', '................'],
  // 無主包袱：一塊布兜起來、頂上打個結
  road_pack: ['................', '.....s....s.....', '....sSs..sSs....', '.....sSzzSs.....', '......zSSz......', '....zzsSSszz....', '...zSSsSSssSz...', '..zSssSsSsssSz..', '..zSsWsssWsssz..', '.zSssssWssssssz.', '.zsssWssssWsssz.', '.zssssssWsssssz.', '.zsssssssssssz..', '..zzssssssszz...', '....zzzzzzz.....', '................'],
  // 封好的祭品包：油布包、十字繩、繩結上一道紅泥印
  cult_parcel: ['................', '................', '...qqqqqqqqqq...', '..qaaaaBaaaaaq..', '..qaAaaBaaaAaq..', '..qaaaaBaaaaaq..', '..qaaaddaaaaaq..', '..qBBBdrRdBBBq..', '..qaaadrrdaaaq..', '..qaaaaddaaaaq..', '..qaAaaBaaaaaq..', '..qaaaaBaaaaaq..', '..qaaaaBaaaaaq..', '...qqqqqqqqqq...', '................', '................'],
  // 一桶水：木桶、鐵箍、提把，水面
  ev2_water: ['................', '.....222222.....', '....2......2....', '...2........2...', '..nnnnnnnnnnnn..', '..nSSSSSSSSSSn..', '..nsSSsSSSsSsn..', '..nbBbBbBbBbbn..', '..23333333333n..', '...nBbBbBbBbn...', '...nBbBbBbBbn...', '...nBbBbBbBbn...', '...2333333332...', '...nBbBbBbBbn...', '....nnnnnnnn....', '................'],
  // 磨石：一塊長方青石，面上一道磨痕
  wi_whet: ['................', '................', '................', '................', '.....zzzzzzzzz..', '....zSSSSSSSSz..', '...zSssWWWsssz..', '..zSssssssWWSz..', '.zzzzzzzzzzzzz..', '.zssssssssssszz.', '.zsssssssssssz..', '.zuuuuuuuuuuuz..', '..zzzzzzzzzzz...', '................', '................', '................'],
  // 朱砂：幾顆朱紅的晶塊，旁邊一撮研好的粉
  zhusha: ['................', '................', '......d.........', '.....dRd........', '....dRRrd.......', '...dRRrrd..d....', '...dRrrrdddRd...', '....drrdRRRrd...', '.....ddRRrrrd...', '......drrrrd....', '.......dddd.....', '..........d.....', '....d.r.drd.r...', '...rdrdrrrrdrd..', '..dddddddddddd..', '................'],
  // 熟皮：硝過的皮捲成一捲，繩子綁著
  leather_t: ['................', '................', '................', '...nnnnnnnnnnn..', '..nBBBBBBBBBBnn.', '.ntBBBBBBBBBnbtn', '.nttttt0ttttnbtn', '.nBBBBB0BBBBnbtn', '.nbbbbb0bbbbnbbn', '.nbbbbb0bbbbnbn.', '..nnnnnnnnnnnn..', '..n...........n.', '................', '................', '................', '................'],
  // 異獸皮：攤開的厚皮，邊上一圈尖毛、身上有黑紋
  beast_hide: ['................', '.e..e.....e..e..', '.ecCe.ceec.eCce.', '..eCCcCCCCcCCe..', '.eCC0CCCC0CCCCe.', 'ecCCC0CC0CCC0Cce', '.eCCCCCCCCC0CCe.', '.ecC0CCCCCCCCce.', 'ecCC0CCC0CC0CCce', '.eCCCCCC0CCCCCe.', '.ecCC0CCCC0CCce.', '..eCCCCCCCCCCe..', '.ecCe.ecce.eCce.', '.e..e......e..e.', '................', '................'],
  // 山君獠牙：比手掌長、彎的白牙，牙根帶血
  bk_fang: ['................', '.....aaaa.......', '....aWWWwa......', '...aWWwwwwa.....', '...awWwwwwa.....', '....awwwwwa.....', '.....awwwwa.....', '......awwwa.....', '.......awwa.....', '.......awwwa....', '.......aawwa....', '........awwda...', '........adRrd...', '.........drrd...', '..........dd....', '................'],
  // 避霧散：一包摺好的藥紙，封口印一朵紅霧
  td_ward: ['................', '.......ww.......', '......wWWw......', '.....wWWWWw.....', '....wWWWWWWw....', '...wWWRRRWWWw...', '..wWWRrWWrRWWw..', '.wWWWWWRRrWWWWw.', '..wWWrRRWWWWWw..', '...wWWWWWWWWw...', '....wWWWWWWw....', '.....wWWWWw.....', '......wWWw......', '.......ww.......', '................', '................'],
  // 封喉膏：一隻小圓膏盒，蓋子打開、裡面墨綠的膏
  wi_fenghou: ['................', '................', '..222222222222..', '.24444444444442.', '..222222222222..', '................', '................', '...2222222222...', '..2jjjjjjjjjj2..', '.2jgGgjjjgjjjj2.', '.24jjjjjjjjjj32.', '.24444444443332.', '.23444444433332.', '..222222222222..', '................', '................'],
  // 清瘟散：攤開的藥紙，上面一堆淡綠的藥粉
  pill_wen: ['................', '................', '................', '................', '................', '.......lL.......', '......lLGl......', '.....lGLGLl.....', '....lLGLLGLl....', '...llGLlLGLll...', '.wwlllllllllww..', 'wWWWWWWWWWWWWWw.', '.wWWWWWWWWWWWWWw', '..wwwwwwwwwwwww.', '................', '................'],
  // 魚會號牌：一塊竹牌，烙號數與一尾魚，頂上穿繩
  yu_tag: ['.......rr.......', '......r..r......', '.......rr.......', '....nnnnnnnn....', '....ntttttBn....', '....ntnBnBBn....', '....ntnBnnBn....', '....ntttttBn....', '....ntttttBn....', '....ntnntnBn....', '....nnnnntBn....', '....ntnntnBn....', '....ntttttBn....', '....nBBBBBBn....', '....nnnnnnnn....', '................'],
  // 歸途符：一條黃符紙，朱砂畫的符紋
  scroll_back: ['.......oo.......', '.....oYYYYo.....', '.....oYrrYo.....', '.....oYYrYo.....', '.....oYrrYo.....', '.....oYrYYo.....', '.....oYrrrY.....', '.....oYYYrYo....', '.....oYrrrYo....', '.....oYrYYo.....', '.....oYrrYo.....', '.....oYYrYo.....', '.....oYrRro.....', '.....oYYYYo.....', '.....oyyyyo.....', '......oooo......'],
  // 帳頁：撕下的一頁：一排名字，紅筆圈起一個
  ledger_page: ['................', '...aaaaaaaaaa...', '..aWWWWWWWWWWa..', '..aW1W1W1WW1Wa..', '..aW1W1W1WW1Wa..', '..aW1W1rrrW1Wa..', '..aW1Wr1W1r1Wa..', '..aW1Wr1W1r1Wa..', '..aW1W1rrrW1Wa..', '..aW1W1W1WW1Wa..', '..aW1W1W1WW1Wa..', '..aWWWWWWWWWWa..', '..aWWWWWWWWWa...', '..aawwawwaaw....', '................', '................'],
  // 青銅藥爐：青銅色三足鼎，兩耳
  stove_bronze: ['................', '...jj......jj...', '...jg......gj...', '...jjjjjjjjjj...', '..jGGGGGGGGGGj..', '..jgGGgggggggj..', '..jgGgYYgggggj..', '..jgggYgggggjj..', '..jgggggggggjj..', '...jgggggggjj...', '....jjjjjjjj....', '....jj..jj.jj...', '...jg...jg..gj..', '...jj...jj..jj..', '................', '................'],
  // 古丹爐：古塚挖出的高身丹爐，層層爐蓋、爐口透紫光
  stove_ancient: ['.......oo.......', '......oYYo......', '.....qqqqqq.....', '....qAaaaaaq....', '...qqqqqqqqqq...', '....qaPpPaPq....', '...qqqqqqqqqq...', '..qAaaoyyoaaaq..', '..qaaayYYyaaaq..', '..qaaaoyyoaaaq..', '..qaaaaaaaaaaq..', '...qqqqqqqqqq...', '...qa..qq..aq...', '...qq..qq..qq...', '................', '................'],
  // 樹皮：一片捲起來的粗樹皮，外面有裂紋
  bark: ['................', '................', '.....nnnnn......', '...nnbnBnbnn....', '..nbBnbnBnbBn...', '.nBnbnBnbnBnbn..', '.nbnBntttttnbn..', '.nnbnttnnnttnn..', '..nnttn...nttn..', '..nttn.....nn...', '..ntn...........', '...nn...........', '................', '................', '................', '................'],
  // 廢符：揉成一團的黃符紙，朱砂畫歪了
  fu_fei: ['................', '................', '................', '.....oo..oo.....', '....oYYooYYo....', '...oYrYYYYrYo...', '..oYYYrooYYYYo..', '..oYrYYrYYoYro..', '.ooYYoYYrYYYYo..', '.oYYrYYYYYrYYoo.', '..oYYYoYrYYYYo..', '..ooYrYYYoYro...', '...oYYoYYYYo....', '....oo.oooo.....', '................', '................'],
  // 百病丸：小木藥盒打開，一盒褐色丸子，紅籤
  quack_pill: ['................', '................', '...nnnnnnnnnn...', '..nBBBBBBBBBBn..', '..nnnnnnnnnnnn..', '..nBrrrrrrrrBn..', '..nBrWrWWrWrBn..', '..nnnnnnnnnnnn..', '..nbcCecCecCbn..', '..nbeecceeccbn..', '..nbcCecCecCbn..', '..nbeecceeccbn..', '..nbbbbbbbbbbn..', '...nnnnnnnnnn...', '................', '................'],
  // 墨：一條黑墨錠，描金字
  ink: ['................', '................', '..........00....', '.........0110...', '........01q10...', '.......01oy10...', '......0111q10...', '.....01oy1q0....', '....0111q10.....', '...01oy1q0......', '..0111q10.......', '..01q110........', '..0q110.........', '...000..........', '................', '................'],
  // 黃紙：一疊裁好的黃紙，攤成扇形
  huangzhi: ['................', '................', '......ooooooooo.', '......oYYYYYYYo.', '....oooooooooYo.', '....oYYYYYYYoYo.', '..oooooooooYoYo.', '..oYYYYYYYoYoYo.', '..oYYYYYYYoYooo.', '..oYYYYYYYoYo...', '..oYYYYYYYooo...', '..oYYYYYYYo.....', '..oYYYYYYYo.....', '..ooooooooo.....', '................', '................'],
  // 山藥燉肉：一隻砂鍋（兩耳、鍋蓋掀開一角），肉塊與山藥
  r_ck_stew: ['................', '....S...S.......', '...S...S...nn...', '....S...S.nBBn..', '..........nBn...', '..nnnnnnnnnn....', '.nWrRtWrRtWn....', 'nnbWrtwWrtwbnn..', 'nbnbbbbbbbbnbn..', '.nBbBbbbbbbbn...', '.nbbbbbbbbbbn...', '.nbbbbbbbbbbn...', '..nbbbbbbbbn....', '...nnnnnnnn.....', '................', '................'],
  // 魚會的魚湯：一碗白湯，一條魚尾翹出碗口
  yu_soup: ['............ss..', '...........sSs..', '....S.S.....sz..', '...S.S.....sz...', '..........sz....', '..nnnnnnnsznn...', '.nWWWWWWWzWWWn..', '.nWWlWWWWWWWWn..', '.nbBBBBBBBBBbn..', '..nbBBBBBBBbn...', '..nbbbbbbbbbn...', '...nbbbbbbbn....', '....nnnnnnn.....', '.....nbbbn......', '....nnnnnnn.....', '................'],
  // 鎮煞丹：一顆大的金紅丹丸，表面一道金符紋，墊在小碟上
  r_gu_zhen: ['................', '.....dddddd.....', '....dRRrrrrd....', '...dRRYYYYrrd...', '...dRYrrrrYrd...', '...drYrYYrYrd...', '...drYrYYrYrd...', '...drYrrrrYrd...', '...drrYYYYrrd...', '....drrrrrrd....', '.....dddddd.....', '..2222222222222.', '.244444444444442', '..2222222222222.', '................', '................'],
  // 無名安神湯：一碗藍紫的湯，冒著熱氣
  cf_an: ['................', '................', '....S..S..S.....', '...S..S..S......', '....S..S..S.....', '................', '..nnnnnnnnnnnn..', '.nPPPPpPPPPPPPn.', '.npPpPPPpPpPpPn.', '.nBbBBBBBBBBBbn.', '..nbBBBBBBBBbn..', '...nbbbbbbbbn...', '....nnnnnnnn....', '.....nbbbbn.....', '....nnnnnnnn....', '................'],
  // 鏽刃：缺口的刀身，一塊塊鏽斑
  blade_rust: ['..............2.', '............22c2', '...........2cW42', '..........2534e.', '.........25ce2..', '........2cW42...', '.......25W4e....', '......2cW42.....', '..oy.25ce2......', '...oyy2e2.......', '....oyyo2.......', '...nboyyo.......', '..nbBn.oyo......', '.nbBn...o.......', 'oyBn............', '.oo.............'],
  // 制式刀槍：一捆刀和槍，繩子綁著
  zhishi: ['.4...........4..', '454.........454.', '.43.........34..', '..23.......32...', '...b3.....3b....', '....b3...3b.....', '.....b3.3b......', '......tttt......', '......tbbt......', '.....3b..b3.....', '....3b....b3....', '...3b......b3...', '..ob........bo..', '.oyo........oyo.', '..o..........o..', '................'],
  // 獵刀：寬背微彎的短刀，木柄纏皮繩
  hunt_knife: ['................', '................', '................', '...........22...', '.........22542..', '.......22554442.', '.....22555544442', '....2555544442..', '...25444442222..', '..2nnbn2222.....', '.nBtBnb.........', 'nBtBnb..........', 'ntBnb...........', '.nnb............', '................', '................'],
  // 斗笠：寬簷尖頂的竹笠，篾條放射，下垂兩條繫繩
  hat: ['................', '................', '.......oo.......', '......otYo......', '.....otYtYo.....', '....otYtYtYo....', '...otYtYtYtYo...', '..otYtYtYtYtYo..', '.otYtYtYtYtYtYo.', 'otttttttttttttto', '.oooooooooooooo.', '....b......b....', '.....b....b.....', '......b..b......', '.......bb.......', '................'],
  // 棉襖：鼓鼓的夾棉短襖，車成一格一格
  cotton: ['................', '....ddd..ddd....', '...dRRRddRRRd...', '..dRrRrWWrRrRd..', '.dRrRrRWWRrRrRd.', '.drRrdRWWRdrRrd.', '.dRrRdRrRrdRrRd.', '.ddrrdRrRrdrrdd.', '..ddddRrRrdddd..', '.....drRrRd.....', '.....dRrRrd.....', '.....drRrRd.....', '.....dRrRrd.....', '.....dddddd.....', '................', '................'],
  // 裘衣：褐色皮袍，白毛領、白毛袖口
  qiu: ['................', '....WWW..WWW....', '...WSWWWWWWSW...', '..nWWWnbbnWWWn..', '.nBbBnBbbBnBbBn.', '.nBbbnBbbBnbbBn.', '.nBbbnBbbBnbbBn.', '.WWWWnBbbBnWWWW.', '.SWWSnBbbBnSWWS.', '....nBbbbbBn....', '....nBbbbbBn....', '....nBbbbbBn....', '...WWWWWWWWWW...', '...SWSWSWSWSS...', '................', '................'],
  // 皮手套：褐色長筒皮手套，筒口一條帶扣
  gloves_lt: ['................', '.....n.n.n......', '....nBnBnBn.....', '....nBnBnBn.....', '....nBnBnBnn....', '..n.nBbBbBnBn...', '.nBnnBbbbbbBn...', '.nBBnbbbbbbbn...', '..nBbbbbbbbn....', '...nbbbbbbn.....', '...noyyyyon.....', '...nbbbbbbn.....', '...nBbbbbbn.....', '...nBbbbbbn.....', '...nnnnnnnn.....', '................'],
  // ---------- 五種袋子：輪廓各不同 ----------
  // 粗布小包：麻布小束口袋，口上一條繩
  bag_cloth: ['................', '................', '................', '......b..b......', '.......bb.......', '......tBBt......', '.....aBttBa.....', '.....attttta....', '....atBttttta...', '....aBtttttta...', '....atttttAta...', '....attttttta...', '.....atttttaa...', '......aaaaa.....', '................', '................'],
  // 行旅皮囊：皮背包，翻蓋、兩條背帶、扣環
  bag_travel: ['................', '.....nnnnnn.....', '....n......n....', '...nnnnnnnnnn...', '..nBBBBBBBBBBn..', '..nBbbbbbbbbbn..', '..nbbbbyybbbbn..', '..nnnnnyynnnnn..', '..nBbbbbbbbbbn..', '..nbBbbbbbbbbn..', '..nbbnbbbbnbbn..', '..nbbnbbbbnbbn..', '..nbbnbbbbnbbn..', '..nbbbbbbbbbbn..', '...nnnnnnnnnn...', '................'],
  // 精工大囊：大背囊，朱紅皮面、金邊金扣、上面捲著鋪蓋
  bag_fine: ['..nnnnnnnnnnnn..', '.nWwWwWwWwWwWwn.', '.nwWwWwWwWwWwWn.', '..nnnnnnnnnnnn..', '.oyyyyyyyyyyyyo.', '.ydRRRRRRRRRRdy.', '.ydRrrrrrrrrrdy.', '.ydrrrrYYrrrrdy.', '.yyyyyyYYyyyyyy.', '.ydRrrrrrrrrrdy.', '.ydrrrrrrrrrrdy.', '.ydrrrrrrrrrrdy.', '.ydrrrrrrrrrrdy.', '.ydddddddddddddy', '..yyyyyyyyyyyyy.', '................'],
  // 鞍囊：一條皮帶連著兩邊各一個皮袋
  wi_an: ['................', '................', '..nnnnnnnnnnnn..', '..nBBBBBBBBBBn..', '..nnnnnnnnnnnn..', '.nnn........nnn.', 'nBBBn......nBBBn', 'nbbbn......nbbbn', 'nnynn......nnynn', 'nbbbn......nbbbn', 'nbbbn......nbbbn', 'nBbbn......nBbbn', 'nbbbn......nbbbn', '.nnn........nnn.', '................', '................'],
  // 馱袋：橫放的長大麻袋，兩頭紮繩
  wi_tuo: ['................', '................', '................', '................', '.b............b.', '..b..........b..', '.atttttttttttta.', 'aBttBtttttBttBta', 'atttttttttttttta', 'atBttttBtttttBta', 'atttttttttttttta', 'aatttttttttttaaa', '.a.aaaaaaaaaa.a.', '.b............b.', '..b..........b..', '................'],
  // 鏟子：直柄、Ｄ形握把、方鏟頭
  shovel: ['......nnnn......', '......n..n......', '......nnnn......', '.......nb.......', '.......nb.......', '.......nb.......', '.......nb.......', '.......nb.......', '......2332......', '....23444432....', '....24444442....', '....24444432....', '....24444432....', '....23444332....', '.....233332.....', '......2222......'],
  // 毒煙丸：墨綠的丸子，冒一縷綠煙
  wi_duyan: ['........G.......', '.......G.G......', '......G...g.....', '.......g.g......', '........g.......', '.......g........', '.....jjjjj......', '....jgGgjjj.....', '...jgGgjjjjj....', '...jgggjjjqj....', '...jjjjjjjqj....', '...jjjjjjqqj....', '....jjjqqqj.....', '.....jjjjj......', '................', '................'],
  // 堆肥：一堆黑褐的漚肥，冒熱氣、冒出兩片芽
  wh_compost: ['................', '................', '....a.....a.....', '...a.....a......', '....a.....a.....', '.......kL.......', '......kLLk......', '.......kk.......', '.....nnbnnn.....', '....nbBbbnbn....', '...nbbnbLbbnn...', '..nbBbbnbbbbbn..', '.nbbnbbbkbnbbbn.', 'nbbbbbnbbbbbnbbn', 'nnnnnnnnnnnnnnnn', '................'],
  // 柳葉弓：貼牛角的反曲弓，弓梢一片柳葉
  m2_bow: ['..........kL....', '.........kLk....', '.........oy.....', '........oyY.....', '.......oyY.5....', '......oyy..5....', '.....oyY...5....', '....nbn....5....', '....nbn....5....', '.....oyY...5....', '......oyy..5....', '.......oyY.5....', '........oyY.....', '.........oy.....', '.........kLk....', '..........kL....'],
  // 霉掉的肉：灰褐的肉塊，長著一片片綠毛
  mold_meat: ['................', '........qqqqq...', '......qqGaaaqq..', '.....qGgGaaxaaq.', '....qGgaaaxaaaq.', '....qaaaxaGgaaq.', '....qaaxGgGgxaq.', '....qGaxaaaxaaq.', '....qqaaaaaaaq..', '....1wqaaaqq....', '...1wW1qqq......', '..1wW1..........', '.11W1...........', '.1W1............', '..1.............', '................']
};
// 抄本：一張方子，紙上畫著煉成的那樣東西（不然四張抄本長得一模一樣）
const ICON_FIX_RX = { rx_r_zx: 'pot_zx', rx_r_zhang: 'pill_zhang', rx_r_qh: 'soup_qh', rx_r_wen: 'pill_wen' };
const ICON_FIX_SHEET = ['................', '..wwwwwwwwwwww..', '..wWWWWWWWWWWw..', '..wW1W1WWWWWWw..', '..wW1W1WWWWWWw..', '..wW1W1WWWWWWw..', '..wW1W1WWWWWWw..', '..wW1W1WWWWWWw..', '..wW1W1WWWWWWw..', '..wW1W1WWWWWWw..', '..wW1W1WWWWWWw..', '..wWWWWWWWrrWw..', '..wWWWWWWWrrWw..', '..wwwwwwwwwwww..', '................', '................'];
for (const id in ICON_FIX_RX) ICON_FIX[id] = (I0) => { const c = fixPX(ICON_FIX_SHEET), g = c.getContext('2d'); g.drawImage(itemIcon(ICON_FIX_RX[id]), 7, 3); return c; };
// 斷銅簪：完好那件的圖從中間斷成兩截、錯開一格；裂銅鏡：鏡面一道黑裂紋
ICON_FIX.relic_lo_x = (I0) => {
  const s = I0('relic_lo'), [c, g] = mkc(16, 16), d = s.getContext('2d').getImageData(0, 0, 16, 16), o = g.createImageData(16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const k = x - y; if (k === 0 || k === 1) continue;   // 簪身沿右上—左下斜放，斷口垂直它
    const [tx, ty] = k > 1 ? [x + 1, y - 1] : [x, y]; if (tx > 15 || ty < 0) continue;
    for (let i = 0; i < 4; i++) o.data[(ty * 16 + tx) * 4 + i] = d.data[(y * 16 + x) * 4 + i];
  }
  g.putImageData(o, 0, 0); return c;
};
ICON_FIX.relic_mid_x = (I0) => {
  const s = I0('relic_mid'), [c, g] = mkc(16, 16); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#0d0c0a';
  for (const [x, y] of [[9, 3], [8, 4], [8, 5], [7, 6], [7, 7], [6, 8], [7, 9], [6, 10], [5, 7], [4, 7], [8, 7], [9, 8], [10, 8]]) g.fillRect(x, y, 1, 1);
  g.globalCompositeOperation = 'source-over'; return c;
};
function fixPX(rows, pal) { const [c, g] = mkc(16, 16); PX(g, rows, Object.assign({}, SHL_ICONS.raw('herb_zx').palette, pal), 0, 0); return c; }
{ const I0 = itemIcon16, FIXC = new Map(); itemIcon16 = function (id) {
  const f = ICON_FIX[id]; if (!f) return I0(id);
  if (!FIXC.has(id)) FIXC.set(id, typeof f === 'function' ? f(I0) : fixPX(f));
  return FIXC.get(id);
}; for (const id in ICON_FIX) { ICONC.delete(id); ICONURL.delete(id); } }
