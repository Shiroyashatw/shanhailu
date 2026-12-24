'use strict';
/* V2-EB 的圖：鬼市骰坊與鬥坑的地圖物件（物件 280–294，casino.js 定義），鬥坑的囂（BEAST.xiao），
 * 以及面板用的小圖（DKART）：牌面、牌背、籌碼、搖錢匣的六種輪圖（飛車、帝江、旋龜、當康、文鰩、空齒）。
 * 畫法照 art.js（俯視、左上受光、外框 OUT）；地圖物件接在 buildRoadSprites 後面，換季一起重畫。 */

// 囂：鬥坑最大的那頭，長臂的猴形獸，背上一路灰鬃（側身朝右，色盤同 charSprite 野獸）
Object.assign(BEAST, {
  xiao: ['................', '.........oooo...', '........oAaaao..', '........oaeaeo..', '........oaaawo..', '...ooo..ooaaoo..', '..oAAAoooaaaaoo.', '.oAaaaaaaaaaaaao', '.oaaaaaaaaaaoaao', '.oaaaaaaaaaaooao', '..oaaaaaaaao.oao', '..oaAAAAAAao.oao', '..oao..oaao..oyo', '..oao..oaao..oo.', '..oyo..oyyo.....', '..oo...ooo......']
});
FOE_SPR.pit_wolf = 'wolf'; FOE_SPR.pit_boar = FOE_SPR.boar; FOE_SPR.pit_redboar = FOE_SPR.redboar; FOE_SPR.pit_xiao = { spr: 'xiao', fur: '#6a6470' };

function buildDarkSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#3a2618', '#5a3c26', '#7a5434', '#9a7048'], iron = ['#2a2a30', '#4a4a54', '#6e6e7a', '#a0a0aa'], brass = ['#6a4a1a', '#a87a2a', '#d8aa4a', '#f2d27a'];
  // 後巷開著的門：崖上一扇半掩的門，裡頭透出暖光（兩格閃）
  defObj(O.EBDOOR, 16, 28, 1, 2, XGD.EBDOOR);
  // 屋裡的門簾：一根橫木掛幾條破布
  defObj(O.CURTAIN, 16, 22, 1, 1, XGD.CURTAIN);
  // 牌桌：寬兩格，暗紅氈面、桌沿磨亮，上面散著幾張牌和一疊籌碼
  defObj(O.CTABLE, 32, 22, 1, 1, CCD.CTABLE);
  OBJSPR[O.CTABLE].ox = 0;
  // 凳子：矮圓凳
  defObj(O.STOOL, 16, 16, 4, 1, DDD.STOOL);
  // 搖錢匣：千機閣造的木櫃，銅邊、三個輪窗、右邊一根拉桿；頂上兩盞小燈輪流亮
  defObj(O.SLOTM, 16, 30, 3, 2, XGD.SLOTM);
  OBJSPR[O.SLOTM].ox = 0;
  // 油燈：木架上一盞豆油燈（兩格閃）；1 是吊在樑上的
  defObj(O.OLAMP, 16, 24, 2, 4, DDD.OLAMP);
  // 坑底：踩爛的沙土；1 血跡、2 爪痕、3 拖痕
  defObj(O.PITF, 16, 16, 4, 1, (g, v) => {
    R(g, 'rgba(60,30,20,.28)', 0, 0, 16, 16);
    for (let i = 0; i < 7; i++) R(g, 'rgba(30,20,14,.35)', (h2(i, v, 287) * 15) | 0, (h2(v, i, 288) * 15) | 0, 2, 1);
    if (v === 1) { R(g, '#5a1414', 4, 6, 6, 4); R(g, '#7a1e1a', 5, 6, 3, 2); R(g, '#5a1414', 10, 10, 2, 2); R(g, '#5a1414', 2, 11, 1, 1); }
    if (v === 2) for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) R(g, 'rgba(20,12,8,.6)', 4 + i * 3 + (j >> 1), 4 + j, 1, 1);
    if (v === 3) { R(g, 'rgba(30,20,14,.45)', 1, 7, 14, 1); R(g, 'rgba(30,20,14,.45)', 2, 9, 12, 1); R(g, 'rgba(90,20,20,.5)', 12, 8, 2, 1); }
  });
  // 木柵：0 橫的、1 直的、2 柵角
  defObj(O.PFENCE, 16, 22, 3, 1, DDD.PFENCE);
  // 閘門：鐵條釘在木框上；0 關著、1 拉開
  defObj(O.PGATE, 16, 24, 2, 1, XGD.PGATE);
  // 火把：柵角的長柄火把（三格火苗）
  defObj(O.PTORCH, 16, 30, 1, 3, XGD.PTORCH);
  // 名冊牌：一塊黑木板上掛十塊紅木牌
  defObj(O.ROSTERB, 16, 30, 1, 1, XGD.ROSTERB);
  // 高台：坑主坐的木台（一格一格拼起來，不畫外框）；1 是鋪紅氈的那一列
  defObj(O.PIT_DAIS, 16, 16, 2, 1, XGD.PIT_DAIS);
  // 獸籠：鐵條籠子；1 裡面有東西（一對發光的眼睛）
  defObj(O.PIT_CAGE, 16, 20, 2, 2, (g, v, f) => {
    shadow(g, 1, 17, 14); R(g, OUT, 1, 2, 14, 16); R(g, '#141010', 2, 3, 12, 14);
    if (v) { R(g, '#3a3030', 4, 10, 8, 6); if (!f) { R(g, '#ffd84a', 5, 9, 1, 1); R(g, '#ffd84a', 9, 9, 1, 1); } }
    for (let x = 2; x < 15; x += 3) { R(g, iron[2], x, 3, 1, 14); R(g, iron[3], x, 3, 1, 1); } R(g, iron[1], 1, 2, 14, 2); R(g, iron[1], 1, 16, 14, 2);
  });
  // 收注的桌子：一把算盤、一碟銅錢、一本帳
  defObj(O.BETDESK, 16, 20, 1, 1, XGD.BETDESK);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildDarkSprites(); }; }

/* ---------- 面板的小圖：都是原尺寸的 canvas，面板放大畫（關掉平滑） ---------- */
const DKART = (function () {
  const C = new Map(), get = (k, w, h, fn) => { if (!C.has(k)) { const [c, g] = mkc(w, h); fn(g); C.set(k, c); } return C.get(k); };
  const SUITC = ['#b8302a', '#2a2a30', '#b8302a', '#2a2a30'];
  // 牌：24×34，白底、圓角、左上一個門的小記號（錢＝銅錢、索＝一串、萬＝萬字、貫＝元寶），點數字面板上寫
  function card(c) {
    return get('c' + (c % 52), 24, 34, (g) => {
      R(g, OUT, 1, 0, 22, 34); R(g, OUT, 0, 1, 24, 32); R(g, '#f4ecd8', 1, 1, 22, 32); R(g, '#fffaf0', 1, 1, 22, 2); R(g, '#d8ccb0', 1, 31, 22, 2);
      const s = Math.floor(c / 13) % 4, col = SUITC[s]; suit(g, s, 15, 3, col); suit(g, s, 3, 25, col);
    });
  }
  function suit(g, s, x, y, col) {
    if (s === 0) { R(g, col, x + 1, y, 4, 1); R(g, col, x, y + 1, 1, 4); R(g, col, x + 5, y + 1, 1, 4); R(g, col, x + 1, y + 5, 4, 1); R(g, col, x + 2, y + 2, 2, 2); }   // 錢
    else if (s === 1) { for (let i = 0; i < 3; i++) { R(g, col, x + 1, y + i * 2, 4, 1); R(g, col, x + 2, y + i * 2 + 1, 2, 1); } }   // 索
    else if (s === 2) { R(g, col, x, y, 6, 1); R(g, col, x + 2, y, 1, 6); R(g, col, x, y + 3, 6, 1); R(g, col, x, y + 5, 2, 1); R(g, col, x + 4, y + 5, 2, 1); }   // 萬
    else { R(g, col, x + 1, y + 1, 4, 3); R(g, col, x, y + 3, 6, 2); R(g, '#f4ecd8', x + 2, y + 2, 2, 1); }   // 貫（元寶）
  }
  const back = () => get('back', 24, 34, (g) => {
    R(g, OUT, 1, 0, 22, 34); R(g, OUT, 0, 1, 24, 32); R(g, '#5a1414', 1, 1, 22, 32);
    for (let y = 3; y < 31; y += 4) for (let x = 3; x < 21; x += 4) R(g, '#8a2a20', x + ((y >> 2) % 2) * 2, y, 2, 2);
    R(g, '#c8a050', 2, 2, 20, 1); R(g, '#c8a050', 2, 31, 20, 1); R(g, '#c8a050', 9, 13, 6, 8); R(g, '#5a1414', 11, 15, 2, 4);
  });
  // 籌碼：0 銅（1 兩）、1 銀（5 兩）、2 紅（10 兩）、3 金（50 兩）
  const CHIP = [['#8a5a2a', '#c88a4a'], ['#8a8a94', '#e0e0e8'], ['#7a1e1a', '#d8433b'], ['#8a6a1a', '#f2d27a']];
  const chip = (i) => get('chip' + i, 12, 8, (g) => {
    const [d, l] = CHIP[i]; R(g, OUT, 1, 0, 10, 8); R(g, OUT, 0, 1, 12, 6); R(g, d, 1, 3, 10, 4); R(g, l, 1, 1, 10, 3); R(g, '#fff', 3, 2, 2, 1); R(g, '#fff', 7, 2, 2, 1); R(g, d, 5, 1, 2, 2);
  });
  // 輪圖：20×20。飛車（千機閣的木鳶車）、帝江（無面、六足四翼的黃囊）、旋龜（鳥首龜身）、當康（長牙的小豬）、文鰩（帶翅的魚）、空齒（齒輪，什麼都不是）
  const SYM = {
    fei: ['....................', '..........oo........', '.........oyyo.......', 'oooo....oyyyyo...ooo', 'owwwooooyyyyyooooww.', '.owwwwwoyyyyyowwww..', '..oowwwwooooowwoo...', '....oowwwwwwwwo.....', '.....ooobbbbooo.....', '......obbbbbbbo.....', '.....obbbbbbbbbo....', '.....orrrrrrrrro....', '.....obbbbbbbbbo....', '......ooooooooo.....', '.....ooo.....ooo....', '....oyyyo...oyyyo...', '....oyoyo...oyoyo...', '....oyyyo...oyyyo...', '.....ooo.....ooo....', '....................'],
    dijiang: ['....................', '....................', '...ooo........ooo...', '..orrro......orrro..', '.orrrrrooooooorrrrro', '.orrrroyyyyyyorrrro.', '..oooyyyyyyyyyyooo..', '....oyyyyyyyyyyo....', '...oyyyyyyyyyyyyo...', '...oyyyyyyyyyyyyo...', '...oyyYyyyyyyYyyo...', '...oyyyyyyyyyyyyo...', '...oYyyyyyyyyyyYo...', '....oYYyyyyyyYYo....', '.....ooooooooooo....', '....ro.ro..or.or....', '...ro..ro..or..or...', '...o...o....o...o...', '....................', '....................'],
    xuangui: ['....................', '....................', '..............ooo...', '.............orrro..', '.............orewyy.', '.......oooooo.orro..', '.....ooggGgggooro...', '....ogGgggGgggGoo...', '...oggGGgggGGgggo...', '...ogggggGgggggGo...', '..oGgGggggggGgggGo..', '..ogggGGgggGGggggo..', '..ooooooooooooooooo.', '...oaao.....oaao....', '...oaao.....oaao....', '....oo.......oo.....', '....................', '....................', '....................', '....................'],
    dangkang: ['....................', '....................', '....................', '.............o.o....', '............oaoao...', '...oooooooooaaaaoo..', '..oAaaaaaaaaaaeaaao.', '.oAaaaaaaaaaaaaaapo.', '.oaaaaaaaaaaaaaaaapo', '.oaaaaaaaaaaaaaowwo.', '.oaaaaaaaaaaaaaow...', '..oaaaaaaaaaaaoo....', '..oAAAAAAAAAAAo.....', '..oaoao...oaoao.....', '..oaoao...oaoao.....', '..oo.oo...oo.oo.....', '....................', '....................', '....................', '....................'],
    wenyao: ['....................', '....................', '......ooooo.........', '.....owwwwwoo.......', '......owwwwwwoo.....', '.......oowwwwwwo....', '..oo.....oooooooooo.', '.obbo..oobbbbbbbbbbo', '.obbbooobbbbbbbbbeo.', '..obbbbbbbbbbbbbbbo.', '.obbbooobbbbbbbbbo..', '.obbo...ooBBBBBBo...', '..oo......oooooo....', '.........owwwwo.....', '........owwwoo......', '.......oowoo........', '........oo..........', '....................', '....................', '....................'],
    gear: ['....................', '....................', '........oooo........', '....oo..oiio..oo....', '...oiioooiiooooiio..', '...oiiiiiiiiiiiio...', '....oiiiiooooiiio...', '..oooiiooo..oooiiooo', '..oiiiio......oiiiio', '..oiiio........oiio.', '..oiiio........oiio.', '..oiiiio......oiiiio', '..oooiiooo..oooiiooo', '....oiiiiooooiiio...', '...oiiiiiiiiiiiio...', '...oiioooiiooooiio..', '....oo..oiio..oo....', '........oooo........', '....................', '....................']
  };
  const SYMPAL = { fei: { o: OUT, w: '#e8dcc0', y: '#d8aa4a', b: '#8a5a34', r: '#b8302a' }, dijiang: { o: OUT, r: '#d8433b', y: '#e8c050', Y: '#c09030' }, xuangui: { o: OUT, r: '#c8402a', e: OUT, w: '#f4f0e6', y: '#e3a94a', g: '#4a7a4a', G: '#2e5a3a', a: '#8a7a5a' },
    dangkang: { o: OUT, a: '#c88a6a', A: '#9a6a50', e: OUT, p: '#e9a0b8', w: '#f4f0e6' }, wenyao: { o: OUT, w: '#d8e8f0', b: '#4a8ab0', B: '#2e6080', e: OUT }, gear: { o: OUT, i: '#6e6e7a' } };
  const sym = (k) => get('s' + k, 20, 20, (g) => PX(g, SYM[k], SYMPAL[k], 0, 0));
  // 銀錠（噴銀子的粒子）
  const ingot = () => get('ingot', 8, 6, (g) => { R(g, OUT, 1, 0, 6, 6); R(g, OUT, 0, 2, 8, 3); R(g, '#c8c8d0', 1, 2, 6, 3); R(g, '#f4f4fa', 2, 1, 4, 2); R(g, '#8a8a94', 1, 4, 6, 1); });
  return { card, back, chip, sym, ingot };
})();
