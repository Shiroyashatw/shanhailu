/* 山海錄 — pixel icon set, v0.3 additions
 * Loaded AFTER js/icons.js (and after js/icons_npc.js when that exists).
 * Same format as icons.js: one char per pixel, '.' = transparent, any other
 * char indexes PAL (or the icon's own palette override).
 * Icons are rasterised at native size (16x16 / 24x24) and exposed as
 *   <i class="px ic-<id>"></i>
 * through an injected <style id="shl-icons-more">.
 * The registry is EXTENDED, not replaced: SHL_ICONS.has/list/size/raw answer
 * for the ids defined here first and fall through to whatever was registered
 * before this script ran.
 * Light comes from the top-left. No anti-aliasing, no gradients.
 */
(function (root) {
  'use strict';

  /* master palette — identical to icons.js, plus a few v0.3 extras at the end */
  var PAL = {
    '0': '#0d0c0a', // ink
    '1': '#2b2723', // soot
    '2': '#4b4640', // dark iron
    '3': '#736d64', // iron
    '4': '#9c958a', // light iron
    '5': '#c6bfb1', // silver
    'w': '#d8cfbd', // bone
    'W': '#f3ecdb', // bone highlight
    'd': '#6e2018', // dark cinnabar
    'r': '#b5382c', // cinnabar
    'R': '#dc6350', // light cinnabar
    'j': '#2f5a45', // dark jade
    'g': '#5f9a7a', // jade
    'G': '#93c9a8', // light jade
    'k': '#34481f', // dark leaf
    'l': '#64873a', // leaf
    'L': '#98b85a', // light leaf
    'o': '#7d5f24', // dark gold
    'y': '#c9a24a', // old gold
    'Y': '#ecd684', // light gold
    'n': '#40291a', // dark leather
    'b': '#75502f', // leather
    'B': '#a57a4a', // light leather
    't': '#cfa878', // tan / hemp
    'v': '#3b2a4a', // dark violet
    'p': '#6d4c80', // violet
    'P': '#a384bc', // light violet
    'e': '#6b3a1f', // dark copper
    'c': '#b26a3a', // copper
    'C': '#dd9a5e', // light copper
    'f': '#e07a2a', // flame
    'F': '#f4c552', // flame core
    'u': '#2a3944', // dark slate
    'z': '#3f5866', // slate shadow
    's': '#587888', // slate
    'S': '#8fb0bc', // mist
    'q': '#3f443a', // dark ash
    'a': '#6f7566', // ash
    'A': '#a3a894', // light ash
    'x': '#8a5a3e', // skin shadow
    'h': '#c08f6a', // skin
    'H': '#e0b48c', // skin light
    /* v0.3 extras */
    'm': '#3a1014', // blood shadow
    'i': '#8c2230', // blood-mist crimson
    'E': '#f2543a', // ember red (leaking light)
    '9': '#fffbea'  // hit-flash white
  };

  var ICONS = {};
  var ORDER = [];
  function def(id, rows, pal) {
    ICONS[id] = { rows: rows, pal: pal || null, size: rows.length };
    ORDER.push(id);
  }

  /* ─────────────────── enemies (24 × 24) ─────────────────── */

  /* 沼蛭 — fat swamp leech rearing up, ring mouth of teeth */
  def('leech', [
    '.......MMMMMMM..........',
    '.....MMOOOOONNMM........',
    '...MMOOOddddddNNMM......',
    '..MOQOOdrRrrRrdNNXM.....',
    '..MOQOdrWwWWwWrdNXM.....',
    '.MOOOdrW0W00W0WrdXXM....',
    '.MOOOdwW000000WwdXXM....',
    '.MOOOdr00w00w00rdXXM....',
    '.MONOdwW00mm00WwdXXM....',
    '.MONNdr0w0mm0w0rdXXM....',
    '.MONNdwW000000WwdXXM....',
    '..MNNNdrW0W00WrdXXXM....',
    '..MNNNNdrwrrwrdXXXXMMM..',
    '...MNNNNddddddXXXXNNNXM.',
    '....MMNNNTTrTTNXXNNNNNXM',
    '......MMNUTTTTTNNNNNNXXM',
    '........MXXXXXXNONNNNXXM',
    '....MMMMMUTTTTTTNONNNXXM',
    '..MMOOOONXXXXXXXNNONNXXM',
    '.MOOQOOONUTTTTTTTNNNXXM.',
    'MOOQOONNNUTTTTTTTNNXXXM.',
    'MOOONNNNXXXXXXXXXXXXXM..',
    'MONNNNXXUTTTTTTNXXXMM...',
    '.MMMMMMMMMMMMMMMMMM.....'
  ], { M: '#12150f', X: '#262b1e', N: '#414a2e', O: '#667244', Q: '#a8b57a', T: '#8f7d4c', U: '#c2b078' });

  /* 沼屍 — bloated drowned corpse draped in weeds */
  def('bogcorpse', [
    '......kkkkMMMMMM........',
    '.....klLllkOOOONMM......',
    '....klLlklkkOOONNNMk....',
    '....kLlkOlkOOOONNNNMlk..',
    '...klLkOOkQOOOONNNNNklk.',
    '...klkOOOlOOOONNNNNNMlk.',
    '...kLkOXXXlOONNXXXXNMk..',
    '...klkXXWWkXONXX00XXMl..',
    '....lkXWWSWXONX0000XMk..',
    '....kOXXWWXXNNXX00XXM...',
    '....MOOXXXXONNNXXXXNM...',
    '....MOOOOOO0N0NNNNNXM...',
    '....MOOOO000000NNNXXM...',
    '.....MOOO0w0ww0NNNXM....',
    '.....MNOO000000NNXXM....',
    '......MNNO0ss0NNXXM.....',
    '...MMMMMNNNssNNXXMMMMM..',
    '.MMOOOONMMNNsNXXMkNNNXXM',
    'MOOQOOONNNMMMsMMMNklNNXM',
    'MOQOOOONNNNNNsNNNNNkLlXM',
    'MOOOlONNNNNNNNNNNNNNklkM',
    'MOOklkNNNNNNNNNNNNNXXklM',
    'MOOkLkNNNXNNNNNNNNXXXXkM',
    'MOOklkNNXNNNNNNNNXXXXXXM'
  ], { M: '#10140f', X: '#2c3d30', N: '#4d6b54', O: '#7a9a7c', Q: '#a8c4a2' });

  /* 逃兵 — ragged soldier, cracked helmet, spear */
  def('deserter', [
    '..2......22222222.......',
    '.252...224444443322.....',
    '.2W2..24555444433332....',
    '.2W42.24W55440443332....',
    '.2542.24554440043332....',
    '..22..24544444033332....',
    '.rBnr2555544440333332...',
    'rdBnd.21111111111112....',
    '.dBn...nh0W0hx0W0xn.....',
    '..Bn...nHhxxhhhxxxn.....',
    '..Bn...nHdhhhxhhxxn.....',
    '..Bn...nHhdhxxxhxxn.....',
    '..Bn...nhx0w0w00x1n.....',
    '..Bn....n1x1x1x1xn......',
    '..Bn.....nx1x1xxn.......',
    '..Bn...dRrrrddrrrrd.....',
    '..Bn.nndrRrrrrrrrdnn....',
    '..Bnnbbbndrrrrrrdn333n..',
    '.nHhnBbbbbnnddddnn24342n',
    '.nhxnBBbbbbbnnnnb2434e2n',
    '..BnnBBtbbbbnbbbbb23e32n',
    '..BnnBtBbbbbbnbbbbb2222n',
    '..BnnBBbbbnbbbnbbbbnbbbn',
    '..Bnn.nBbbn.nbbn.nbbnbbn'
  ]);

  /* 紅霧妖 — faceless figure condensing out of crimson mist */
  def('wraith', [
    '........................',
    '..........XXXX..........',
    '........XXNNNNXX........',
    '.......XNNOOONNNX.......',
    '......XNOOQOONNNNX......',
    '......XNOOOONNNNNX......',
    '......XNWWXNNXWWNX......',
    '......XNWWWNNWWWNX......',
    '......XNNOONNNNNNX......',
    '.......XNNXXXNNXX.......',
    '...X...XXXMMMXXX....X...',
    '.....XXXNNXXNNNXXX......',
    '..X.XXNNNOOONNNNNXXX....',
    '...XXNNOOOOONNNNNNXXX.X.',
    '..XXNNOOQOOONNNNNNNXXX..',
    '.XXNNOOOOOONNNNXNNNNXX..',
    '.XNNOOOXNOONNNNXXNNNNXX.',
    'XXNNOOXXNOONNNNX.XNNNNX.',
    'XNNOOX.XNNONNNNX..XNNNXX',
    'XNOOX..XNNNNNNXX...XNNNX',
    'XNOX...XXNNNNNX..X..XNNX',
    'XNX.X...XNNNNXX.....XNX.',
    '.X....X.XXNNXX..X...X.X.',
    '...X.....XXXX.X....X....'
  ], { M: '#2a0a0e', X: '#5a141a', N: '#8c2230', O: '#b5382c', Q: '#dc6350' });

  /* 遠征亡卒 — undead expedition soldier, rusted lamellar, banner pole stub */
  def('soldier_dead', [
    '...................B....',
    '......2222222.....nBn...',
    '....22e44443322...nBndd.',
    '...24e5444c33332..nBnrrd',
    '...2454e44433e32..nBnrd.',
    '...245444ce33332..nBndr.',
    '..225554444333322.nBn.d.',
    '...2111111111112..nBn...',
    '...21WWwwwwww412..nBn...',
    '...21w000w000412..nBn...',
    '...21w0R0w0R0412..nBn...',
    '...21wwwwwwww412..nBn...',
    '...21wwww0www412..nBn...',
    '....1www0w0ww41...nBn...',
    '....14w1w1w1w41...nBn...',
    '.....14wwwww41....nBn...',
    '..22222123332122222nBn2.',
    '.24434322222222344e4332.',
    '243e3324343434343234e332',
    '2333332323e323232233c332',
    '2dd2dd2dddddddddd2dd2dd2',
    '243343243434e4343234e332',
    '23e3332323232c2322333332',
    '2dd2dd2dddddddddd2dd2dd2'
  ]);

  /* 酉神殘影 — shade of the fallen Rooster god: porcelain cracked, red light leaking */
  def('rooster', [
    '.......y...Y...y........',
    '......dRd.dRd.dRd..y....',
    '......dRrddRrddRrddRd...',
    '.....dRRrrRRrrRRrrrRrd..',
    '.....drrrdrrrrdrrrrrdd..',
    '......1WWWEww11ww4441...',
    '.....1WWWwr11wwwww4441..',
    '....1WWww11000www44441..',
    '..ooooooW0FEr0www44441..',
    'oYYYyyyow0Erd0www44441..',
    'oYyyyyooww000Ewww44441..',
    'oyo0E000wwwwwrEww44441..',
    'oo.oyyyo1wwwwwwEw4441...',
    '....oood1wwwwwwr44441...',
    '....drRrd1wwwww4E44441..',
    '....drRrd1Www4www4r4441.',
    '.....drd1WWww4www4w4E441',
    '......d.1Www4www4ww4wr41',
    '.......1WWwEwww4ww4ww441',
    '......1WWwrww.4ww4ww4w41',
    '.....1.WwEww.w4w.4ww4.41',
    '.......W.rw..w4...w4..4.',
    '......w...w...4..w....4.',
    '.........w.......4......'
  ]);

  /* 守墓俑 — terracotta tomb guardian, cracked clay */
  def('golem', [
    '.............MMM........',
    '............MOONM.......',
    '...........MOONNM.......',
    '.........MMMONNXM.......',
    '.......MMOOOMMMNMM......',
    '......MNNONNONNXNXM.....',
    '.....MNONNONNONXNXXM....',
    '.....MOQQOOOONNNNNXM....',
    '.....MOMMMMOONMMMMXM....',
    '.....MOXMGXOONXMGXXM....',
    '.....MOOXXOOONNXXNXM....',
    '.....MOOOOOONXNN0NXM....',
    '.....MOOOOOOXXN00NXM....',
    '.....MOOMMMMNMMMM0XM....',
    '......MOOOMMMMMN0XM.....',
    '......MNOOOONNNNXXM.....',
    '.......MMNOONNNXMM......',
    '....MMMMMNNNNNXXMMMMM...',
    '..MMOOOOMMXXXXXMMNNNNMM.',
    '.MOOQOOONNMMMMMNNNNNNXXM',
    'MOQOMOOOMNNNMNNNMNNNMXXM',
    'MOOOMOQOMNNNMNONMNNXMXXM',
    'MMMMMMMMMMMMMMMMMMMMMMMM',
    'MOOMOOOMNNNMNNNMNNXMXXXM'
  ], { M: '#24140e', X: '#5c3626', N: '#8a553c', O: '#b07a58', Q: '#d2a07a' });

  /* 墓主 — mummified noble in a jade burial suit sewn with gold thread */
  def('tomblord', [
    '.22222222222211111111111',
    '.00000000000000000000000',
    '..y.y..11111111111..y.y.',
    '..G.r..1yYyyyyyyo1..r.G.',
    '..y.y.jjjjjjjjjjjjj.y.y.',
    '..r.G.jGGgoGGgoGggj.G.r.',
    '..y.y.jGggoGggogggj.y.y.',
    '....G.joooYoooYoooj.G...',
    '......jG00oGggo00gj.....',
    '......jg0PoGggo0Pgj.....',
    '......joooYoooYoooj.....',
    '......jnxnoGgjogggj.....',
    '......jxnnoggjogggj.....',
    '......joooYoooYoooj.....',
    '......jgggo000ogggj.....',
    '.......jggo0w0oggj......',
    '........jjjooojjj.......',
    '...jjjjjjjooooojjjjjjj..',
    '.jjGGgoGGgoGggoGggogggjj',
    'jGgoGGgoGggoGggogggogggj',
    'jggoGggoGggogggogggogggj',
    'joooYoooYoooYoooYoooYooj',
    'jGgoGggoGggogggogggogggj',
    'jggogggogggogggogggogggj'
  ]);

  /* ───────────────────── items (16 × 16) ───────────────────── */

  /* 淬毒油 */
  def('poison_oil', [
    '................',
    '......nBBn......',
    '......nbbn......',
    '.....vvvvvvl....',
    '......vpPvlL....',
    '......vttvl.....',
    '.....vpPppvl....',
    '....vpPppppvL...',
    '...vpPpppppvvl..',
    '...vpPppppvvvl..',
    '...vpppppvvvvL..',
    '...vppppvvvvv...',
    '....vvvvvvvv.l..',
    '.............L..',
    '................',
    '................'
  ]);

  /* 解毒丸 */
  def('antidote', [
    '................',
    '................',
    '................',
    '................',
    '....kkkkkkkk....',
    '...kLwWwllwWwk..',
    '..kLlWwwllWwwlk.',
    '.kLllw44llw44llk',
    '.kLlllllwWwllllk',
    '.kllllllWwwllllk',
    '..kllkllw44llkk.',
    '...kkllklllllk..',
    '.....kkllllkk...',
    '.......kkkk.....',
    '................',
    '................'
  ]);

  /* 粗茶 */
  def('tea', [
    '......S....S....',
    '.....S......S...',
    '.....S...S..S...',
    '......S.S..S....',
    '......S.S..S....',
    '.........S......',
    '..nnnnnnnnnnnn..',
    '.nBkkllllllkkbn.',
    '.nBBkkkkkkkkbbn.',
    '.nBBBbbbbbbbben.',
    '..nBtBbbbbbbbn..',
    '..nBBbbbbbbben..',
    '...nBbbbbbben...',
    '....nnbbbbnn....',
    '.....neeeen.....',
    '......nnnn......'
  ]);

  /* 沼鐵 */
  def('bog_iron', [
    '................',
    '................',
    '.....kkk..kk....',
    '...1klLlk1lLk1..',
    '..1cklllcCklkc1.',
    '.1cCckkcCccekce1',
    '.1cCccecccce2ee1',
    '1ecccc21ccee22e1',
    '1eccce211ecce2e1',
    '1eecee2ccCcee221',
    '.1eee21cCccee21.',
    '.1e2221eccee221.',
    '..1221.1eee221..',
    '...11...11111...',
    '................',
    '................'
  ]);

  /* 蛭腺 */
  def('leech_gland', [
    '................',
    '......mm........',
    '.....mRrm.......',
    '.....mrim.......',
    '....mmrrmmm.....',
    '...mrRRrrrrmm...',
    '..mrRWRrrrrrim..',
    '..mRWRrrrdrriim.',
    '..mRRrrrdrrriim.',
    '..mrrrrdrrriiim.',
    '..mrrrrrrriiidm.',
    '...mrrrriiiidm..',
    '....mmiiiidmm...',
    '......mmmmm..R..',
    '.............r..',
    '................'
  ]);

  /* 軍牌 */
  def('dogtag', [
    '......bttb......',
    '.....b....b.....',
    '.....t....t.....',
    '......t..t......',
    '.....2t22t2.....',
    '....245tt432....',
    '....24500432....',
    '....2444e332....',
    '....24114c32....',
    '....244e3332....',
    '....2e113132....',
    '....2c433e32....',
    '....24113322....',
    '....2e3c3322....',
    '.....222222.....',
    '................'
  ]);

  /* 神骨碎片 */
  def('bone_relic', [
    '..........Y.....',
    '...y......11....',
    '.........1W1..y.',
    '........1WW1....',
    '..Y.....1Ww41...',
    '.......1WWw41...',
    '......1WWyw41.y.',
    '......1WwYw41...',
    '.....1WWyww41...',
    '.y...1WwYw441...',
    '....1WWyww41....',
    '....1Www4411..Y.',
    '...1Ww44111.....',
    '...1w411....y...',
    '....11..........',
    '.......y........'
  ]);

  /* 線香 */
  def('incense', [
    '....b...b...b...',
    '....yo..yo..yo..',
    '....yo..yo..yo..',
    '.....yo.yo.yo...',
    '.....yo.yo.yo...',
    '.....yo.yo.yo...',
    '......yoyoyo....',
    '......yoyoyo....',
    '......yoyoyo....',
    '.....drRrrrrd...',
    '......rdrdrd....',
    '......rdrdrd....',
    '......rdrdrd....',
    '......rdrdrd....',
    '......r.r.r.....',
    '................'
  ]);

  /* 血苔 */
  def('blood_moss', [
    '................',
    '................',
    '................',
    '......R...R.....',
    '...R.drd.drd.R..',
    '..drddrRddRrdrd.',
    '.drRrdrrrrrrdRrd',
    '.drrrrRrdrRrrrrd',
    'drRrdrrrrrrrdrRd',
    'drrrrrdrRrdrrrrd',
    'mdrdrrrrrrrrdrdm',
    '.mddmdrdrdrdmddm',
    '..m33m2dmd2m33m.',
    '...2332222332...',
    '....22222222....',
    '................'
  ]);

  /* ─────────── combat actions / techniques (16 × 16) ─────────── */

  def('a_attack', [
    '.Y............Y.',
    '....nnnnnnnnn...',
    '...nHHnHHnHhnn..',
    'Y.nHHHnHHnHhnhn.',
    '..nHHhnHhnhhnhn.',
    '..nHhhnhhnhhnxn.',
    '..nnnnnnnnnnnxn.',
    '..nHHHHHHhhnxxn.',
    '..nHhhhhhhxnxn..',
    '...nnnnnnnnxxn..',
    '...nhhhhhxxxn...',
    '....nhhhxxxn....',
    '....nnnnnnnn....',
    '................',
    '................',
    '................'
  ]);

  def('a_defend', [
    '................',
    '..uuuuuuuuuuuu..',
    '..uSSSSSsssszu..',
    '..uSSssssssszu..',
    '..uSsssWWssszu..',
    '..uSssWWWWsszu..',
    '..uSssWWWWszzu..',
    '..uSsssWWsszzu..',
    '..uSsssssszzzu..',
    '...uSsssszzzu...',
    '...uSssszzzzu...',
    '....uSsszzzu....',
    '.....uszzzu.....',
    '......uzzu......',
    '.......uu.......',
    '................'
  ]);

  def('a_wait', [
    '................',
    '.....WWWWWW.....',
    '...WWSSSSSSWW...',
    '..WS........SW..',
    '..W...WWWW...W..',
    '.WS..WSSSSW..SW.',
    '.W..WS....SW..W.',
    '.W..W..WW..W..W.',
    '.W..W...W..W..W.',
    '.W..WS.SW..W.SW.',
    '.WS..WWW..SW.W..',
    '..W......SW.....',
    '..WS....SW......',
    '...WWWWWW.......',
    '....SSSS........',
    '................'
  ]);

  def('a_retreat', [
    '................',
    '..r.r.r.........',
    '.rrrrr..........',
    '.rRRrr..........',
    '..rRrr..........',
    '..rrr...........',
    '..rrrr...r.r.r..',
    '...rr.....rrrrr.',
    '..........rrRRr.',
    '..ddd.....rrRr..',
    '...........rrr..',
    '...d......rrrr..',
    '...........rr...',
    '................',
    '..........ddd...',
    '...........d....'
  ]);

  /* 橫斬 */
  def('t_slash', [
    '................',
    '................',
    '................',
    '.....WWWWWW.....',
    '...WWWWWWWWWW...',
    '.WWWYYYYYYYWWWW.',
    'WWYYyyoooyyYYWWW',
    'WYyo......oyYYWW',
    'Yy..........oyYW',
    'y............oYW',
    '..............yW',
    '...............Y',
    '................',
    '................',
    '................',
    '................'
  ]);

  /* 奪命 */
  def('t_execute', [
    '.......oo.......',
    '.......nb.......',
    '.......nb.......',
    '.....oyyyyo.....',
    '......2W42......',
    '......2W42......',
    '......2W42......',
    '.....d2W42d.....',
    '....dr2W42rd....',
    '...drR2W42rrd...',
    '...dRr2W42rrd...',
    '...drrr24rrrd...',
    '...drrrr2rrrd...',
    '....drrrrrrd....',
    '.....dddddd.....',
    '................'
  ]);

  /* 突刺 */
  def('t_thrust', [
    '................',
    '................',
    '...WWWWWW.......',
    '..........22....',
    '.55555....2W22..',
    '........r.2WW52.',
    'BBBBBBBBBB2W5552',
    'nnnnnnnnnn24442.',
    '........d.2422..',
    '.55555....22....',
    '................',
    '...WWWWWW.......',
    '................',
    '................',
    '................',
    '................'
  ]);

  /* 掃腿 */
  def('t_sweep', [
    '................',
    '................',
    '................',
    '................',
    '..............nn',
    '............nnBB',
    '..........nnBBnn',
    '........nnBBnn..',
    '......nnBBnn....',
    'W...nnBBnn.....W',
    'WW.nBBnn......WW',
    '.WWWnn......WWW.',
    '..WWWWWWWWWWWW..',
    '....55555555....',
    '.t..t.....t...t.',
    '................'
  ]);

  /* 重劈 */
  def('t_cleave', [
    '..............nn',
    '............nnBn',
    '..2222....nnBBn.',
    '.245542.nnBBnn..',
    '.2455442BBnn....',
    '.24554442n......',
    '.2W5554442......',
    '2WW55544442.....',
    '2WWW5555442.....',
    '.2WWWWWW52......',
    '...22222........',
    '.nnn.YWY.nnn....',
    'nBBbn.Y.nBbbn...',
    'nBbbn...nbbbn...',
    'nbbbbn.nbbbbn...',
    'nnnnnn.nnnnnn...'
  ]);

  /* 震地 */
  def('t_quake', [
    '.............nB.',
    '............nBn.',
    '...........nBn..',
    '....2222..nBn...',
    '...245542nBn....',
    '..2455544Bn.....',
    '..245554432.....',
    '..244544332.....',
    '...2443332......',
    '....22222..W....',
    'W.Y.fFFf..Y.....',
    'aaa0af0a0aaaaaaa',
    'qq0qq0q0q00qqqqq',
    'q0qq0qq0qqq0qqqq',
    '0qqq0qqq0qqq0qqq',
    '................'
  ]);

  /* 瞄準 */
  def('t_aim', [
    '.............tW.',
    '............tBtW',
    '....rrrrr...B.t.',
    '..rrr...rrrB....',
    '.rr.......Br....',
    '.r...rrr.B.r....',
    'rr..rr.rB..rr...',
    'r...r.W5r...r...',
    'r...r.52r...r...',
    'r...r...r...r...',
    'rr..rr.rr..rr...',
    '.r...rrr...r....',
    '.rr.......rr....',
    '..rrr...rrr.....',
    '....rrrrr.......',
    '................'
  ]);

  /* 連珠 */
  def('t_volley', [
    '................',
    '.......55W......',
    '........B5......',
    '.......B.5......',
    '......B...55W...',
    '.....B.....B5...',
    '....B.....B.5...',
    '..rB.....B...55W',
    '..Rr....B.....B5',
    '.d.....B.....B.5',
    '.....rB.....B...',
    '.....Rr....B....',
    '....d.....B.....',
    '........rB......',
    '........Rr......',
    '.......d........'
  ]);

  /* 擒拿 */
  def('t_grapple', [
    '................',
    '.....nnnnnnn....',
    '.....nHHhhxn....',
    '....nHHHhhhxn...',
    '...nHHHHHhhhxn..',
    '...nHHHHHhhhhn..',
    '..nnHnHHnHhnhhn.',
    'ddddHnHHnHhnhddd',
    'rRRnHnHhnhhnhrrr',
    'rrrnhnhhnhhnxrrr',
    'rrrrnnnnnnnnrrrr',
    'dddddddddddddddd',
    '................',
    '................',
    '................',
    '................'
  ]);

  /* 內勁 */
  def('t_inner', [
    '.....yYYYYy.....',
    '...yY......Yy...',
    '..y..n.n.n.n.y..',
    '.Y..nHnHnHnHn.Y.',
    '.Y..nHnHnHnhn.Y.',
    'Y...nHnHnhnhn..Y',
    'Y.n.nHHHHhhhn..Y',
    'Y.nHnHHHhhhhn..Y',
    'Y.nHHHHYYhhhn..Y',
    'Y..nHHYFFYhhn..Y',
    '.Y.nHHHYYhhxn.Y.',
    '.Y..nHhhhhxxn.Y.',
    '..y..nhhhxxn.y..',
    '...yY.nnnnn.Yy..',
    '.....yYYYYy.....',
    '................'
  ]);

  /* 盾擊 */
  def('t_bash', [
    '............W...',
    '..........Y.W.Y.',
    '...........YWY..',
    '.........WWWFWWW',
    '...nnnnn...YWY..',
    '..nBBBBbn.Y.W.Y.',
    '.nBBBBbbbn..W...',
    'nBBB22bbbbn.....',
    'nBB2542bbbn.....',
    'nBB2442bbbn.....',
    'nBbb22bbbbn.....',
    '.nbbbbbbbn......',
    '..nbbbbbn.......',
    '...nnnnn........',
    '................',
    '................'
  ]);

  /* 遊身 */
  def('t_evade', [
    '................',
    '................',
    '................',
    '...zz..ss...WW..',
    '...zz..ss...WW..',
    '..zzz.sss..WWW..',
    '.zzzzsssssWWWWW.',
    'z.zzs.ss.W.WS...',
    '..zz..ss...WS...',
    '..zzz.sss..WWS..',
    '.zz.zss.s.WW.S..',
    '.z...s...sW...S.',
    'zz..ss...WW...S.',
    '................',
    '................',
    '................'
  ]);

  /* 崩岩擊 */
  def('s_beng', [
    '................',
    '.........2222...',
    '........244432..',
    '.......24544.32.',
    '.......2444.F332',
    '.nnnnnW.22.F2332',
    'nHHHHhnYF.F.2432',
    'nHHHnhnFFF.24332',
    'nHHhnhnYF.F.2332',
    'nhhhnxnW.22.F232',
    '.nnnnn.2443.F32.',
    '.......24433.2..',
    '........24332...',
    '.........2222...',
    '................',
    '................'
  ]);

  /* 調息 */
  def('s_xi', [
    '.....GGGGGG.....',
    '...GG......GG...',
    '..G....jj....G..',
    '.G....jGGj....G.',
    '.G....jGgj....G.',
    'G......jj......G',
    'G....jjggjj....G',
    'G...jGggggGj...G',
    'G...jgjggjgj...G',
    'G...jgjggjgj...G',
    '.G.jjgjggjgjj.G.',
    '.GjGGgggggggGjG.',
    '..jgggjjjjgggj..',
    '...jjjGGGGjjj...',
    '.....GGGGGG.....',
    '................'
  ]);

  /* 疾行 */
  def('s_jixing', [
    '................',
    '.WW.............',
    '.WWWW...........',
    '..wWWWW.nnnn....',
    '.WWWWWWWnBBbn...',
    '..wwWWWWnBbbn...',
    '....wwWWnBbbn...',
    '.55...wwnBbbn...',
    '........nBbbnn..',
    '.555...nBBbbbbnn',
    '......nBBbbbbbbn',
    '..55..nBbbbbbbbn',
    '......nnnnnnnnnn',
    '......1111111111',
    '................',
    '................'
  ]);

  /* 破陣 */
  def('s_pozhen', [
    '.......nB.......',
    '.......nB.......',
    '......rnBr......',
    '......dnBd......',
    '.......nB.......',
    '.......22.......',
    '.zzz..2W52..zzz.',
    'zSssz.2W52.zSssz',
    'zSsszY2W52YzSssz',
    'zssszS2W52szsssz',
    'zsszzSs25sszzssz',
    '.zsz.zs..sz.zsz.',
    '..z...z..z...z..',
    '.....Y.YY.Y.....',
    '................',
    '................'
  ]);

  /* 鴉影 */
  def('s_yaying', [
    '................',
    '................',
    '....ssss........',
    '...szzzzs.......',
    '.33zzrzzzs......',
    '333zzzzzzzs.....',
    '...zuzzzzzzs.s..',
    '....uuzzzzzzs...',
    '....uuuzzzzzz.s.',
    '.....uuuzzzzz.z.',
    '......uuuzzz.z.u',
    '.......uuuz.u.z.',
    '.......3.3.u...u',
    '......33.33...u.',
    '................',
    '................'
  ]);

  /* ───────────────────── status (16 × 16) ───────────────────── */

  def('st_bleed', [
    '................',
    '.....d..........',
    '....drd.........',
    '....drd.....d...',
    '...drRrd...drd..',
    '...drRrd...drd..',
    '..drRrrrd.drRrd.',
    '..drRrrrd.drrrd.',
    '..drrrrrd..ddd..',
    '..drrrrrd.......',
    '...drrrd...d....',
    '....ddd...drd...',
    '.........drRrd..',
    '.........drrrd..',
    '..........ddd...',
    '................'
  ]);

  def('st_poison', [
    '..........L.....',
    '...LL....L.L....',
    '..L..L....L.....',
    '...LL..v........',
    '......vpv...L...',
    '......vpv.......',
    '.....vpPpv......',
    '....vpPpppv.....',
    '...vpPpplLpv....',
    '...vpPppLlpv....',
    '...vppppppvv....',
    '...vpppppvvv....',
    '....vppvvvv.....',
    '.....vvvvv...L..',
    '................',
    '................'
  ]);

  /* 破甲 */
  def('st_break', [
    '................',
    '.222222..22222..',
    '.2554442r244332.',
    '.254442r2443332.',
    '.25442r24433332.',
    '.254442r2433332.',
    '.2544442r243332.',
    '.244442r2443332.',
    '.24442r24433332.',
    '..24442r2433322.',
    '..244442r243322.',
    '...24442r24332..',
    '....2442r2432...',
    '.....222.222....',
    '................',
    '................'
  ]);

  /* 失衡 */
  def('st_stagger', [
    '................',
    '................',
    '.........Y......',
    '...Y....YWY.....',
    '..YWY.ooYoo.....',
    '...Yooo...ooo...',
    '..oo........oo..',
    '.oo..........o..',
    '.y...........yY.',
    '.yy.........yYWY',
    '..yyy.....yyyY..',
    '....yyyYyyy.....',
    '......YWY.......',
    '.......Y........',
    '................',
    '................'
  ]);

  /* 侵蝕 */
  def('st_corrupt', [
    '................',
    '..i.......i.....',
    '...i.....i..i...',
    '...ri...ir.i....',
    '....ri.ir.r.....',
    '.i...rrrrr......',
    '..ii.rRRRri..ii.',
    '....irRERRrrii..',
    '...irrRRRrri....',
    '..ii.rrrrr.ii...',
    '.i...ir.ri...i..',
    '....ir...ri.....',
    '...ii.....ir....',
    '..i.........i...',
    '................',
    '................'
  ]);

  def('st_guard', [
    '................',
    '................',
    '...........G....',
    '..........GGG...',
    '.2222222.GGGGG..',
    '.2554432...G....',
    '.2544332...G....',
    '.2444332...G....',
    '.2443332...G....',
    '.2443332........',
    '..24332.........',
    '..23332.........',
    '...232..........',
    '....2...........',
    '................',
    '................'
  ]);

  /* 蓄力 */
  def('st_charge', [
    '................',
    '.f.....f.....f..',
    '..f....f....f...',
    '...f.......f....',
    '.......F........',
    '......fFf.......',
    '.....fFWFf......',
    '.ff.fFWWWFf.ff..',
    '.....fFWFf......',
    '......fFf.......',
    '.......F........',
    '...f.......f....',
    '..f....f....f...',
    '.f.....f.....f..',
    '................',
    '................'
  ]);

  def('st_evade', [
    '................',
    '................',
    '.........WWW....',
    '........W...W...',
    '............W...',
    '.SWWWWWWWWWW....',
    '................',
    '...SWWWWWWWWWWW.',
    '................',
    '.SWWWWWWWW......',
    '..........W.....',
    '......W...W.....',
    '.......WWW......',
    '................',
    '................',
    '................'
  ]);

  /* ──────────────────── map nodes (16 × 16) ──────────────────── */

  /* DEV-DYN 動態地點（SPEC-DYN 3.2 六類；畫在灰窯原地圖的空位上） */
  /* 流寇營：交叉的刀、破帳、營火 */
  def('n_dyn_camp', [
    'n.............n.',
    '.5n..........5n.',
    '..5n........5n..',
    '...5n......5n...',
    '....5n....5n....',
    '.....5n..5n.....',
    '......5nn5......',
    '......n55n......',
    '.....nbn.nbn....',
    '....ntbbnbBtn...',
    '...ntbbn0nBbtn..',
    '..ntbbbn0nBbbtn.',
    '.nnnnnn000nnnnnn',
    '......fFfFf.....',
    '.....dfrfRfd....',
    '....22222222....'
  ]);
  /* 獸巢：土丘上的獸穴、一雙發亮的眼、洞口外的骨頭 */
  def('n_dyn_den', [
    '................',
    '......nnnn......',
    '....nnBBBbnn....',
    '...nBBlBbbbbn...',
    '..nBBbbbbbbbbn..',
    '.nBbbbnnnnbbbbn.',
    '.nBbbn0000nbbbn.',
    'nBbbn000000nbbbn',
    'nBbn00F00F00nbbn',
    'nbbn00000000nbbn',
    'nbbn00000000nbnn',
    'nnnnnnnnnnnnnnn.',
    '..w.wW....Ww.w..',
    '.wWw..w..w..wWw.',
    '..w..........w..',
    '................'
  ]);
  /* 遊方市集：布招攤棚 */
  def('n_dyn_fair', [
    '.......n........',
    '......nYn.......',
    '.....nyYyn......',
    '....nyYyYyn.....',
    '...nrRrRrRrn....',
    '..nrRrRrRrRrn...',
    '.nnnnnnnnnnnnn..',
    '..n.........n...',
    '..n..ttbt...n...',
    '..n.tBtBtb..n...',
    '..nbbbbbbbbbn...',
    '..nBttttttttn...',
    '..nb.......bn...',
    '..nb.......bn...',
    '.2222222222222..',
    '................'
  ]);
  /* 遺跡／裂隙：塌開的石門、往下的階、紫光 */
  def('n_dyn_relic', [
    '................',
    '....55555555....',
    '...5444444443...',
    '..54433333334...',
    '..543222222234..',
    '..54200000023...',
    '..5420vpv0023...',
    '..5420pPp0023...',
    '..54200v00023...',
    '..542000000234..',
    '..532.333..23...',
    '..53.33333..3...',
    '.2223333333222..',
    '.2333333333332..',
    '2222222222222222',
    '................'
  ]);
  /* 災後廢墟：缺口的斷牆、焦黑的柱、餘燼與煙 */
  def('n_dyn_ruin', [
    '..........3.....',
    '.........3.3....',
    '..4.......3.....',
    '.454......1.....',
    '.4543.....1.....',
    '.45433....1..4..',
    '.454333...1.454.',
    '.4543334..1.453.',
    '.45433343.1.453.',
    '.454333433114533',
    '.45433343341453.',
    '.4543334334E453.',
    '.454333433fEf53.',
    '.aaaAaaaAaaaaAa.',
    'qqqqqqqqqqqqqqqq',
    '................'
  ]);
  /* 季節祭壇：石壘野壇、三炷香 */
  def('n_dyn_altar', [
    '.....F..F..F....',
    '.....w..w..w....',
    '.....r..r..r....',
    '.....r..r..r....',
    '...nnnnnnnnnn...',
    '...nyYyyyyyyn...',
    '...nnnnnnnnnn...',
    '....n555544n....',
    '....n544443n....',
    '...n55444433n...',
    '...n54443332n...',
    '..n5544433322n..',
    '..n5444333222n..',
    '.nnnnnnnnnnnnnn.',
    '.22222222222222.',
    '................'
  ]);

  /* 官道驛站 */
  def('n_station', [
    '..n.............',
    '..nrr...........',
    '..nrRrr.........',
    '..nrr...........',
    '..n....uuuuuu...',
    '..n...uSSSSSsu..',
    '..n..uSsSsSsSsu.',
    '..n.uuuuuuuuuuuu',
    '..n..wwwwwwwwt..',
    '..n..wwnnwwwwt..',
    '..n..wwnnwwnwt..',
    '..n..wwnnwwwwt..',
    '.nnn.wwnnwwwwt..',
    '2222222222222222',
    '................',
    '................'
  ]);

  /* 破曉營 */
  def('n_camp', [
    '...........n....',
    '...........nrrrr',
    '...........nrYYr',
    '......n....nYYYY',
    '.....ntn...n....',
    '....ntttn..n....',
    '...ntttBbn.n....',
    '..ntttnBBbnn....',
    '.ntttn0nBBbn....',
    '.nttn000nBbbn...',
    'ntttn000nBBbbn..',
    'nttn00000nBbbbn.',
    'nnnn00000nnnnnn.',
    '.22222222222222.',
    '................',
    '................'
  ]);

  /* 野徑岔口 */
  def('n_cross', [
    '................',
    '.......nn.......',
    '...nnnnnBn......',
    '..nBBBBBBn......',
    '.nBBbbbbbn......',
    '..nbbbbbBnnnnn..',
    '...nnnnnBBBBBBn.',
    '......nBBbbbbbbn',
    '......nbBbbbbbn.',
    '......nnBnnnnn..',
    '.......nB.......',
    '.......nB.......',
    'tt.....nB.....tt',
    '.ttt...nB...ttt.',
    '...tttttttttt...',
    '......tttt......'
  ]);

  /* 腐骨沼 */
  def('n_swamp', [
    '................',
    '...b........b...',
    '...b..l.....b.l.',
    '...l.l...w..l.l.',
    '.l.l.l..w.w.l.l.',
    '.l.l.l.w..w.ll..',
    '.l.ll..w.w..l...',
    '..ll.zzwzwzzzl..',
    '.zzzzuuwuwuuuzz.',
    'zuuuu0uuu0uuuuuz',
    'zu00uuuu0uuu00uz',
    '.zuuuzzuuuuzuuz.',
    '..zzzuuuu0uuzz..',
    '....zzzzzzzz....',
    '................',
    '................'
  ]);

  /* 酉神裂口 */
  def('n_rift', [
    '.....R..........',
    '........R.......',
    '..R.............',
    '......d.....R...',
    '.1111drd11111...',
    '12221dERd222211.',
    '122221dERd222221',
    '1222221dEFd22221',
    '122221dEFRd22221',
    '12221dRFEd222221',
    '1221dEFRd2222221',
    '.121dREd2222221.',
    '..11dERd222211..',
    '....1drd1111....',
    '......d.........',
    '................'
  ]);

  /* 撿骨師營地 */
  def('n_bonecamp', [
    '................',
    '................',
    '....n...........',
    '...nBn.....111..',
    '...nBbn...1wWw1.',
    '..nBBbbn..10w01.',
    '..nBnbbn..1www1.',
    '.nBB0nbbn..141..',
    '.nBn00nbn.wWWWw.',
    'nBBn000nbnw444w.',
    'nBn0000nbwWWWWWw',
    'nnn0000nnw44444w',
    '.222222221111111',
    '................',
    '................',
    '................'
  ]);

  /* 鴉巢 */
  def('n_crow', [
    '................',
    '.4rs............',
    '..zszz.......sr4',
    '...zzz1.n..zzsz.',
    '...n.n..n.1zzz..',
    '...nbn.nb..n.n..',
    '....nbnbn.nbn...',
    '.n...nbbnnbn....',
    '..bn..nbbbn..n..',
    '...bnnnbbnnnb...',
    '......nbBn......',
    '......nbBn......',
    '......nbBn......',
    '.....nbbBn......',
    '....nnbbbnn.....',
    '................'
  ]);

  /* 無名古塚 */
  def('n_tomb', [
    '................',
    '................',
    '......kkkk......',
    '....kklLllkk....',
    '...klLllllllk...',
    '..klLlllllllkk..',
    '.klLl222222lllk.',
    '.klll244443lllk.',
    'klLll240003llllk',
    'kllll240003llkkk',
    'kllkl240003lklkk',
    'kkllk240003kllkk',
    '.11112222221111.',
    '................',
    '................',
    '................'
  ]);

  /* DEV-NODE 地點模板的 6 個類型圖示（SPEC-NODE 3.2）：比 15 個手畫地點小一號、只有一個重點色，地圖上一眼分得出是「小地方」 */
  /* 採集點（植物）：一叢藥草 */
  def('n_site_herb', [
    '................',
    '................',
    '.......L........',
    '...L..LlL..L....',
    '..LlL.Llk.LlL...',
    '..Llk..lk.Llk.L.',
    '...lk.Llkk.lk.Ll',
    '...lkLlk.k.lkLlk',
    '....lklk..klkk..',
    '..L.kklk.Lkkk...',
    '..LlkkkkLlkk....',
    '...lkkkkklk.....',
    '....kkkkkkk.....',
    '..1111111111....',
    '.111111111111...',
    '................'
  ]);
  /* 採集點（礦）：岩塊上一道礦脈 */
  def('n_site_ore', [
    '................',
    '................',
    '.....2222.......',
    '....244432......',
    '...24433322.....',
    '..2433C33322....',
    '..243Cc33332....',
    '.2433c3C33322...',
    '.233C3cc33332...',
    '.2333Cc3332222..',
    '.23333c333233322',
    '.22333333223333.',
    '..1222222212222.',
    '..1111111111111.',
    '................',
    '................'
  ]);
  /* 聚落：矮棚與炊煙 */
  def('n_site_hut', [
    '................',
    '..........5.....',
    '.........4......',
    '..........4.....',
    '.....tt..nn.....',
    '....tBBt.nn.....',
    '...tBBBBtnn.....',
    '..tBBBBBBBt.....',
    '.tBBBbbbBBBt....',
    '.nnnnnnnnnnnn...',
    '..nb0bbbb0bn....',
    '..nb0bbbb0bn....',
    '..nbbbnnbbbn....',
    '..nbbbn0bbbn....',
    '.111111111111...',
    '................'
  ]);
  /* 地標：一塊立石 */
  def('n_site_mark', [
    '................',
    '................',
    '.......222......',
    '......24442.....',
    '......24332.....',
    '......243321....',
    '......2o3321....',
    '......243321....',
    '......2o3321....',
    '......243321....',
    '......243321....',
    '.....2443321....',
    '.....2433321....',
    '...1112222211...',
    '..111111111111..',
    '................'
  ]);
  /* 廟壇：小廟與一點香火 */
  def('n_site_shrine', [
    '................',
    '.......dd.......',
    '......drrd......',
    '.....drrrrd.....',
    '....drrrrrrd....',
    '...dddddddddd...',
    '.....n4334n.....',
    '.....n3003n.....',
    '.....n30F3n.....',
    '.....n30f3n.....',
    '.....n3003n.....',
    '....2222222.....',
    '...222222222....',
    '..1111111111....',
    '................',
    '................'
  ]);
  /* 關口：橫木與旗 */
  def('n_site_gate', [
    '................',
    '..n.............',
    '..nrrr..........',
    '..nrRrr.........',
    '..nrrr..........',
    '..nd............',
    '..n.............',
    '..n.............',
    '.nBn............',
    '.nBnwwrrwwrrwwr.',
    '.nBnnnnnnnnnnnn.',
    '.nBn........nb..',
    '.nBn........nb..',
    '.nbn........nb..',
    '1111111111111111',
    '................'
  ]);

  def('n_unknown', [
    '......zz........',
    '....zSSSSSz.....',
    '...zSs...sSz.z..',
    '...SS.....SS....',
    '.z..z....zSS..z.',
    '........zSSs....',
    '..z....zSSz.....',
    '.......SSz...z..',
    '.......SS.......',
    '...z....z.......',
    '.......SS....z..',
    '..z....SS.......',
    '.zzz.z....zz.zz.',
    'zzzzzzzz.zzzzzzz',
    '................',
    '................'
  ]);

  /* ─────────────────── faction emblems (16 × 16) ─────────────────── */

  /* 破曉軍團 */
  def('f_dawn', [
    '.......yy.......',
    '..y....yy....y..',
    '...y...YY...y...',
    '....y......y....',
    '......oooo......',
    '....ooYYYYoo....',
    '.y.oYYYYYYyyo.y.',
    '..oYYWYYYYyyyo..',
    '..oYYYYYYyyyyo..',
    '...o............',
    'yy.o2222222222..',
    'ybbyWWWWWWWW552.',
    'yy.o2222222222..',
    '...o............',
    '................',
    '................'
  ]);

  /* 鴉衛 */
  def('f_crow', [
    '................',
    '.....33333......',
    '...33wwwww33....',
    '..3wwww0000w3...',
    '..3www1200003...',
    '.3www10r0000w3..',
    '.3ww11000000w3..',
    '.31000000000w3..',
    '.3www2000000w3..',
    '.3wwwww0000003..',
    '..3wwww100003...',
    '..3wwwww10003...',
    '...33www1033....',
    '.....33333......',
    '................',
    '................'
  ]);

  /* 天星商會 */
  def('f_star', [
    '................',
    '.......Y........',
    '.....yyYyy......',
    '...yyooYooyy....',
    '..yooooYooooy...',
    '..yoYooYooYoy...',
    '.yoooYoYoYoooy..',
    '.yooooYYYooooy..',
    'YYYYYYYWYYYYYYY.',
    '.yooooYYYooooy..',
    '.yoooYoYoYoooy..',
    '..yoYooYooYoy...',
    '..yooooYooooy...',
    '...yyooYooyy....',
    '.....yyYyy......',
    '.......Y........'
  ]);

  /* ─────────────────── street figures (16 × 16) ─────────────────── */

  def('fig_man', [
    '......0000......',
    '.....011110.....',
    '....01111110....',
    '....01HHHH10....',
    '....0H0HH0h0....',
    '....0HHHHhh0....',
    '.....0hhhx0.....',
    '....00000000....',
    '...0sSSSSssz0...',
    '...0sSSSSssz0...',
    '...0HbbbbbbH0...',
    '....0sSsszz0....',
    '....0nn00nn0....',
    '....0nn00nn0....',
    '....01100110....',
    '.....00..00.....'
  ]);

  def('fig_woman', [
    '.......00.......',
    '......0110......',
    '.....011y10.....',
    '....01111110....',
    '....01HHHH10....',
    '....0H0HH0h0....',
    '.....0HHhh0.....',
    '.....000000.....',
    '....0rRRrrd0....',
    '...0HrRRrrdH0...',
    '....0tttttt0....',
    '....0rRrrrd0....',
    '...0rRRrrrdd0...',
    '...0rRrrrrdd0...',
    '...0rrrrrddd0...',
    '....00000000....'
  ]);

  def('fig_child', [
    '................',
    '................',
    '................',
    '................',
    '.....00..00.....',
    '....01100110....',
    '....01111110....',
    '....0HHHHHh0....',
    '....0H0HH0h0....',
    '.....0HHhh0.....',
    '.....000000.....',
    '....0HLLllH0....',
    '....00Lllk00....',
    '.....0nnnn0.....',
    '.....010010.....',
    '......0..0......'
  ]);

  def('fig_soldier', [
    '.......r.....5..',
    '......0r0...050.',
    '.....022220.050.',
    '....02455320.B..',
    '....02222220.B..',
    '....0H0HH0h0.B..',
    '.....0HHhh0..B..',
    '....00000000.B..',
    '...0244444320B..',
    '...0243434320B..',
    '...0H2dddd23HB..',
    '....02343430.B..',
    '....02200220.B..',
    '....0nn00nn0.B..',
    '....01100110.B..',
    '.....00..00.....'
  ]);

  def('fig_elder', [
    '................',
    '......0000......',
    '.....0wWWw0.....',
    '....0wHHHHw0....',
    '....0H0HH0h0....',
    '.nn.0wHHhhw0....',
    '.n...0wWw40.....',
    '.n..00wWw400....',
    '.n.0aAwWw4aq0...',
    '.n.0aAAw4aaq0...',
    '.nH0aAAAaaaq0...',
    '.n..0aAaaaq0....',
    '.n..0aAaaaq0....',
    '.n..0aAaaqq0....',
    '.n..0aaaaqq0....',
    '.n..00000000....'
  ]);

  def('fig_hooded', [
    '......0000......',
    '.....0pPpv0.....',
    '....0pPppvv0....',
    '....0p0000v0....',
    '....0pS00Sv0....',
    '....0pv00vv0....',
    '....0ppvvvv0....',
    '...00pPpvvv00...',
    '...0pPppvvvv0...',
    '...0pPppvvvv0...',
    '...0pPpppvvv0...',
    '...0pppppvvv0...',
    '...0ppppvvvv0...',
    '...0pppvvvvv0...',
    '...0vvvvvvvv0...',
    '....00000000....'
  ]);

  // 挑擔的貨郎（DEV-SICK 流浪商人）— straw hat, shoulder pole, two baskets
  def('fig_peddler', [
    '................',
    '......0000......',
    '....0tttttt0....',
    '...0bttttttb0...',
    '..0bbbbbbbbbb0..',
    '....0H0HH0h0....',
    '.....0HHhh0.....',
    '0BBBB0kllk0BBBB0',
    '.y..0kLLllk0..y.',
    '.y..0kLLllk0..y.',
    '.y..0HttttH0..y.',
    '0bb0.0kllk0.0bb0',
    '0Btb.0kllk0.btB0',
    '0bbb0nn00nn0bbb0',
    '.000.110011.000.',
    '.....00..00.....'
  ]);

  /* ─────────────────── hit effects (24 × 24) ─────────────────── */

  def('fx_slash', [
    '....................WWW.',
    '.................WWW99Y.',
    '..............WWW999YYy.',
    '............WWW999YYyy..',
    '..........WWW999YYyy....',
    '........WWW999YYyy......',
    '.......WW999YYYy........',
    '......WW999YYyy.........',
    '.....WW999YYyy..........',
    '....WW999YYy............',
    '....W999YYy.............',
    '...WW99YYy..............',
    '...W999YYy..............',
    '..WW99YYy...............',
    '..W999YYy...............',
    '..W99YYy................',
    '.WW99YYy................',
    '.W99YYy.................',
    '.W99Yy..................',
    '.W9YYy..................',
    '.W9Yy...................',
    '.W9y....................',
    '.WYy....................',
    '.Wy.....................'
  ]);

  def('fx_blunt', [
    '...........ff...........',
    '...........fF...........',
    '...........FF...........',
    '...f.......FF.......f...',
    '....fF.....FF.....Ff....',
    '.....FF...FWWF...FF.....',
    '......FFF.FWWF.FFF......',
    '.......FWFWWWWFWF.......',
    '........WWW99WWW........',
    '.......FWW9999WWF.......',
    '......FWW999999WWF......',
    'ffFFFFWWW999999WWWFFFFff',
    'ffFFFFWWW999999WWWFFFFff',
    '......FWW999999WWF......',
    '.......FWW9999WWF.......',
    '........WWW99WWW........',
    '.......FWFWWWWFWF.......',
    '......FFF.FWWF.FFF......',
    '.....FF...FWWF...FF.....',
    '....fF.....FF.....Ff....',
    '...f.......FF.......f...',
    '...........FF...........',
    '...........Ff...........',
    '...........ff...........'
  ]);

  def('fx_arrow', [
    '.....................S.W',
    '....................S.W5',
    '...................S.W5.',
    '..................S.W5.S',
    '.................S.W5.S.',
    '................S.W5.S..',
    '.................W5.S...',
    '................W5.S....',
    '...............W5.S.....',
    '..............W5........',
    '.............W5.........',
    '.......W....W5..........',
    '.......W9..W5...........',
    '.......W99W5............',
    '.......W999Y............',
    '..YY..W9999Y............',
    '......WYYYYYY...........',
    '..fFY.W.................',
    '.....Y.Y................',
    '....F...F...............',
    '...f..Y..f..............',
    '......F.................',
    '......f.................',
    '........................'
  ]);

  def('fx_claw', [
    '...............r........',
    '..............r.........',
    '.........r....Rr.....r..',
    '........r.....Rr....r...',
    '........Rr...Rr.....Rr..',
    '.......Rr....Rr....Rr...',
    '.......REr..REr....REr..',
    '......REr...REr...REr...',
    '......REr..REr....REr...',
    '.....REr...REr...REr....',
    '.....REEr.REEr...REEr...',
    '.....REEr.REEr...REEr...',
    '....REEr..REEr..REEr....',
    '....REEr.REEr...REEr....',
    '....REEr.REEr...REEr....',
    '....REr..REEr...REr.....',
    '...REr...REEr..REr......',
    '...REr..REr....REr......',
    '...Rr...REr....Rr.......',
    '...Rr...REr....Rr.......',
    '...r....Rr.....r........',
    '........Rr..............',
    '.......r................',
    '.......r................'
  ]);

  /* ───────────────────────── UI (16 × 16) ───────────────────────── */

  /* 探查 */
  def('ui_explore', [
    '......nnnn......',
    '.....n....n.....',
    '.....n....n.....',
    '....nnnnnnnn....',
    '....n222222n....',
    '...nfFFFFFFfn...',
    '..nfFYYYYYFFfn..',
    '..nfFYWWYYFffn..',
    '..nfFYWWYFFffn..',
    '..nfFYYYFFfffn..',
    '..nfFFFFFffffn..',
    '...nfffffffdn...',
    '....n222222n....',
    '....nnnnnnnn....',
    '.......rr.......',
    '.......dr.......'
  ]);

  def('ui_talk', [
    '................',
    '..1111111111....',
    '.1WWWWWWWWWw1...',
    '1WWwwwwwwwwww1..',
    '1Ww3333w33www1..',
    '1Wwwwwwwwwwww1..',
    '1Ww33w33333ww1..',
    '1Wwwwwwwwwwww1..',
    '1Www333w33ww41..',
    '.1wwwwwwwww41...',
    '..111ww41111....',
    '....1w41........',
    '...1w41.........',
    '...141..........',
    '...11...........',
    '................'
  ]);

  def('ui_codex', [
    '................',
    '..uuuuuuuuuuuu..',
    '..uSSSSSSSzssu..',
    '..uSwwwssswwwu..',
    '..uSw1wssszssu..',
    '..uSwwwssszssu..',
    '..uSw1wssswwwu..',
    '..uSwwwssszszu..',
    '..uSw1wssszszu..',
    '..uSwwwssswwwu..',
    '..uSsssssszszu..',
    '..uSrrrssszszu..',
    '..uSrRrssswwwu..',
    '..uSrrrzzzzzzu..',
    '..uuuuuuuuuuuu..',
    '...5555555554...'
  ]);

  def('ui_rep', [
    '..drrd....drrd..',
    '..dRrrd..dRrrd..',
    '...dRrrddRrrd...',
    '....dRrrRrrd....',
    '.....dRrrrd.....',
    '......dood......',
    '.....ooyyoo.....',
    '....oyYYYyyo....',
    '...oyYWYyyyyo...',
    '...oyYYyoyyyo...',
    '...oyYyoooyyo...',
    '...oyyyyoyyoo...',
    '....oyyyyyoo....',
    '.....oooooo.....',
    '................',
    '................'
  ]);


  /* ─────────────── DEV-CAMP 製藥與露營（16 × 16） ─────────────── */

  /* 行腳藥爐 */
  def('stove', [
    '................',
    '.......nn.......',
    '......nBBn......',
    '....nnnnnnnn....',
    '...nCCCcccccn...',
    '...nnnnnnnnnn...',
    '..ecCCcccccceee.',
    '.ecCCccccccceeee',
    '..eCccc000ccee..',
    '..eCcc0fFf0cee..',
    '..ecc0fFFf0eee..',
    '...ecc0000eee...',
    '....eeeeeeee....',
    '....e.e..e.e....',
    '...e..e..e..e...',
    '................'
  ]);

  /* 柴 */
  def('wood', [
    '................',
    '................',
    '..........nnn...',
    '.........nBtBn..',
    '......nnnntYtn..',
    '....nnbbBnBtBn..',
    '..nnbbBBnnnnn...',
    '.nBtBnnbbbbbbn..',
    'nBtYtBnnnnnnn...',
    'ntYtBn.nnnnnnnn.',
    '.nBtBnybbbBBnBtn',
    '..nnnnnnnnnnBtYt',
    '.nnbbBBbbbbnntBn',
    'nBtBnnnnnnnn.nn.',
    'ntYtn...........',
    '.nnn............'
  ]);

  /* 火折子 */
  def('tinder', [
    '..........F.....',
    '.........fFf....',
    '.........fFf....',
    '.........EfE....',
    '........nnnn....',
    '.......nBtnn....',
    '.......nkLln....',
    '......nkLlkn....',
    '......nkllkn....',
    '.....nkLlkn.....',
    '.....nyyyyn.....',
    '....nkLlkn......',
    '....nkllkn......',
    '...nkLlkn.......',
    '...nnnnn........',
    '................'
  ]);

  /* 藥渣 */
  def('dregs', [
    '................',
    '................',
    '................',
    '................',
    '................',
    '......k..l......',
    '.....qkqqkq.....',
    '....qkaqkqqaq...',
    '...qqaAqqlkqaq..',
    '..nqkqqaqqqkqqn.',
    '.nBnnnnnnnnnnnbn',
    '.nBtBBbbbbbbbbbn',
    '..nBBbbbbbbbben.',
    '...nnbbbbbbenn..',
    '.....nnnnnnn....',
    '................'
  ]);

  /* 止血散 */
  def('pot_zx', [
    '................',
    '......d..d......',
    '.......dd.......',
    '......5ww5......',
    '.......55.......',
    '.....5wWWw5.....',
    '....5wWWWWw5....',
    '...5wWWWWWWw5...',
    '..5wWWwrRwWWw5..',
    '..5wWwrRRrwWw5..',
    '..5wWWwrrwWww5..',
    '..5wWWWwwWwww5..',
    '..5wwWWwwwww45..',
    '...55wwwww445...',
    '.....555555.....',
    '................'
  ]);

  /* 祛瘴丸 */
  def('pill_zhang', [
    '................',
    '................',
    '.........lL.....',
    '........lLlk....',
    '.......lLlk.....',
    '....ooolkk......',
    '...oYYyyo.......',
    '..oYWYyyyo......',
    '..oYYyyyyo.ooo..',
    '..oyyyyyoooYYyo.',
    '...oyyyoooYWYyyo',
    '....oooo.oYYyyyo',
    '.........oyyyyyo',
    '..........oyyyo.',
    '...........ooo..',
    '................'
  ]);

  /* 回春丹 */
  def('dan_hc', [
    '.......Y........',
    '....Y..Y..Y.....',
    '.....Y...Y......',
    '......dddd......',
    '....ddRRrrdd....',
    '...dRWRRrrrrd...',
    '...dRRRrrrrrd...',
    '..dRRrrrrrrrdd..',
    '..drrrrrrrrrrd..',
    '..drrrrrrrrdmd..',
    '...drrrrrrddmd..',
    '...ddrrrrdddm...',
    '....ddddddmm....',
    '...oyyyyyyyyo...',
    '..oYYYyyyyyyyo..',
    '...oooooooooo...'
  ]);

  /* 驅寒湯 */
  def('soup_qh', [
    '....S....S......',
    '...S....S...S...',
    '....S....S.S....',
    '...S....S...S...',
    '....S.......S...',
    '................',
    '..uuuuuuuuuuuu..',
    '.uSCCfFFffCcczu.',
    '.uSsCcfffcccszu.',
    '.usSsccccccsszu.',
    '..uSsssssssszu..',
    '..usSssssssszu..',
    '...usssssszzu...',
    '....uuzzzzuu....',
    '.....uzzzzu.....',
    '......uuuu......'
  ]);

  /* ─────────────── /DEV-CAMP ─────────────── */

  /* ─────────────── DEV-WX 天候加深（16 × 16）：天況 8 種、風四級、連日天象 5 種、遮蔽用品 ─────────────── */

  /* 晴：太陽（舊金，左上亮） */
  def('wx_clear', [
    '................',
    '.......yy.......',
    '..y....yy....y..',
    '...y........y...',
    '......oooo......',
    '.....oYWWYo.....',
    '....oYWWYYyo....',
    '.yy.oWWYYYyo.yy.',
    '.yy.oYYYYyyo.yy.',
    '....oyYYyyyo....',
    '.....oyyyyo.....',
    '......oooo......',
    '...y........y...',
    '..y....yy....y..',
    '.......yy.......',
    '................'
  ]);
  /* 陰：灰雲 */
  def('wx_overcast', [
    '................',
    '................',
    '................',
    '......qqqq......',
    '.....qA55Aq.....',
    '..qqqA5555Aqq...',
    '.qA55A5555AAAq..',
    'qA5555AAAAAAAAq.',
    'qAAAAAAAAAAAAaq.',
    'qaAAAAAAAAAAaaq.',
    '.qaaaaaaaaaaaq..',
    '..qqqqqqqqqqqq..',
    '................',
    '................',
    '................',
    '................'
  ]);
  /* 雨：灰雲＋疏落雨點 */
  def('wx_rain', [
    '................',
    '......qqqq......',
    '.....qA55Aq.....',
    '..qqqA5555Aqq...',
    '.qA55AAAAAAAAq..',
    'qA55AAAAAAAAAaq.',
    'qAAAAAAAAAAAaaq.',
    '.qaaaaaaaaaaaq..',
    '..qqqqqqqqqqqq..',
    '................',
    '...S....S....S..',
    '...s....s....s..',
    '.....S....S.....',
    '.....s....s.....',
    '................',
    '................'
  ]);
  /* 大雨：黑雲＋密的斜雨 */
  def('wx_downpour', [
    '................',
    '.....111111.....',
    '...1124443211...',
    '..123333332221..',
    '.12333222222221.',
    '.12222222222221.',
    '..111111111111..',
    '....S...S...S...',
    '...S...S...S...S',
    '..s...s...s...s.',
    '.S...S...S...S..',
    'S...S...S...S...',
    '...s...s...s....',
    '..S...S...S.....',
    '................',
    '................'
  ]);
  /* 霧：細的霧帶 */
  def('wx_fog', [
    '................',
    '................',
    '..AAAAAAAA......',
    '................',
    '....5AAAAAAAAA..',
    '................',
    '.AAAAAAAAAAa....',
    '................',
    '.....AAAAAAAAAA.',
    '................',
    '..aAAAAAAAa.....',
    '................',
    '.......aaaaaa...',
    '................',
    '................',
    '................'
  ]);
  /* 大霧：厚的霧牆 */
  def('wx_heavyfog', [
    '................',
    '.5AAAAAAAAAAAA..',
    '.aAAAAAAAAAAAAa.',
    '................',
    '..5AAAAAAAAAAAA.',
    '.aAAAAAAAAAAAAa.',
    '................',
    '5AAAAAAAAAAAAA..',
    'aAAAAAAAAAAAAAa.',
    '................',
    '..5AAAAAAAAAAAAA',
    '.aaAAAAAAAAAAaa.',
    '................',
    '.aaaaaaaaaaaaa..',
    '................',
    '................'
  ]);
  /* 雪：雪花 */
  def('wx_snow', [
    '................',
    '..w.........w...',
    '.www.......www..',
    '..w....W....w...',
    '.....W.W.W......',
    '......WWW.......',
    '....WWWWWWW.....',
    '......WWW.......',
    '.....W.W.W......',
    '.......W........',
    '................',
    '...w.......w....',
    '..www.....www...',
    '...w.......w....',
    '................',
    '................'
  ]);
  /* 大雪：黑雲＋成排雪花＋風痕 */
  def('wx_blizzard', [
    '................',
    '.....111111.....',
    '...1124443211...',
    '..123333332221..',
    '.12222222222221.',
    '..111111111111..',
    '................',
    '.W...W...W...W..',
    'WWW.WWW.WWW.WWW.',
    '.W...W...W...W..',
    '..SSSSSSSSSS....',
    '...W...W...W....',
    '..WWW.WWW.WWW...',
    '...W...W...W....',
    '....SSSSSSSSSS..',
    '................'
  ]);

  /* 風四級：無風（兩條靜止的淡線）→ 有風（一道）→ 大風（兩道）→ 狂風（三道亮白＋飛線） */
  def('wd_0', [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '...AAAAAAAAAA...',
    '................',
    '.....aaaaaa.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
  ]);
  def('wd_1', [
    '................',
    '................',
    '................',
    '................',
    '..........SSS...',
    '.........S...S..',
    '.............S..',
    '.SSSSSSSSSSSS...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
  ]);
  def('wd_2', [
    '................',
    '................',
    '................',
    '..........SSS...',
    '.........S...S..',
    '.............S..',
    '.SSSSSSSSSSSS...',
    '................',
    '...SSSSSSSSS....',
    '............S...',
    '.........S..S...',
    '..........SS....',
    '................',
    '................',
    '................',
    '................'
  ]);
  def('wd_3', [
    '................',
    '..........WWW...',
    '.........W...W..',
    '.............W..',
    'WWWWWWWWWWWWW...',
    '................',
    '.555555555555555',
    '................',
    '..WWWWWWWWWW....',
    '............W...',
    '.........W..W...',
    '..........WW....',
    '................',
    '....55555555....',
    '................',
    '................'
  ]);

  /* 連日天象：颶風（漩渦）、寒流（冰柱）、熱旱（烈日裂土）、雷雨季（雷雲閃電）、紅霧潮（紅霧帶） */
  def('wx_typhoon', [
    '................',
    '.....SSSSSS.....',
    '...SS...........',
    '..S.............',
    '..S...ssss......',
    '...S.sSSSSs.....',
    '....sSuuuuSs....',
    '....sSuzzuSs....',
    '....sSuzzuSs....',
    '....sSuuuuSs....',
    '.....sSSSSs.S...',
    '......ssss...S..',
    '.............S..',
    '...........SS...',
    '.....SSSSSS.....',
    '................'
  ]);
  def('wx_cold', [
    '................',
    '................',
    '.SSSSSSSSSSSSSS.',
    '.sSsSssSsSsSsSs.',
    '..s.s..s.s.s.s..',
    '..s.s..s...s.s..',
    '..s....s...s....',
    '..S....s........',
    '.......S........',
    '................',
    '...W.......W....',
    '..WWW.....WWW...',
    '...W.......W....',
    '................',
    '................',
    '................'
  ]);
  def('wx_drought', [
    '................',
    '......yyyy......',
    '....yYYYYYYy....',
    '...yYWWYYYYYy...',
    '...yYYYYYYYYy...',
    '....yyyyyyyy....',
    '................',
    'cccccccccccccccc',
    'CCcCCCnCCCCcCCCC',
    'cccnccncccnccccc',
    'ccncccnccnccccnc',
    'eecneeneeneeneee',
    'eeeeeneeeeeneeee',
    '................',
    '................',
    '................'
  ]);
  def('wx_thunder', [
    '................',
    '.....111111.....',
    '...1124443211...',
    '..123333332221..',
    '.12222222222221.',
    '..1111YY111111..',
    '......YY........',
    '.....YY.........',
    '....YYYYY.......',
    '......YY........',
    '.....YY.........',
    '....YY..........',
    '....Y...........',
    '................',
    '................',
    '................'
  ]);
  def('wx_redmist', [
    '................',
    '................',
    '..iiiiiiiiii....',
    '.iRRiiiiiiiim...',
    '................',
    '....iiiiiiiiiii.',
    '...iRiiiiiiiiim.',
    '................',
    '.iiiiiiiiiiii...',
    'iRRiiiiiiiiiim..',
    '................',
    '.....iiiiiiiiii.',
    '....imiiiiiiim..',
    '................',
    '................',
    '................'
  ]);

  /* 蓑衣斗笠：麻色斗笠＋草編蓑衣 */
  def('h_straw', [
    '................',
    '.......nn.......',
    '......nttn......',
    '.....ntttBn.....',
    '....nttBBBBn....',
    '..nnttBBBBbbnn..',
    '.nbbbbbbbbbbbbn.',
    '..nnnnnnnnnnnn..',
    '...oyoyoyoyoy...',
    '..oyoYoyoyoyoo..',
    '..oyoyoyoyoyoo..',
    '.oyoYoyoyoyoyoo.',
    '.oyoyoyoyoyoyoo.',
    'oyoYoyoyoyoyoyoo',
    'oooooooooooooooo',
    '................'
  ]);
  /* 油布棚：上了桐油的斜頂布棚＋三根竿 */
  def('tarp', [
    '................',
    '................',
    '......n.........',
    '.....nCe........',
    '....nCCce.......',
    '...nCCccce......',
    '..nCCcccccee....',
    '.nCCcccccccee...',
    'nCCcccccccccceee',
    '.eeeeeeeeeeeeee.',
    '.n.....n......n.',
    '.n.....n......n.',
    '.n.....n......n.',
    '.n.....n......n.',
    'qaaqaaqqaaqaaqaq',
    '................'
  ]);
  /* 鋪蓋：捆起來的朱紅被褥＋麻繩 */
  def('bedroll', [
    '................',
    '................',
    '................',
    '................',
    '...dddddddddd...',
    '..dRRRntRRRRRd..',
    '.dRrrrntrrrrrrd.',
    '.drmdrntrrrrrrd.',
    '.drdmrntrrrrrrd.',
    '.drrrrntrrrrrrd.',
    '..drrrntrrrrrd..',
    '...dddnndddddd..',
    '................',
    '................',
    '................',
    '................'
  ]);
  /* 濕柴：同柴的輪廓換成濕冷的石板藍，加兩滴水 */
  def('wood_wet', [
    '....S...........',
    '...sS.....nnn...',
    '...s.....nBtBn..',
    '......nnnntYtn..',
    '....nnbbBnBtBn..',
    '..nnbbBBnnnnn...',
    '.nBtBnnbbbbbbn..',
    'nBtYtBnnnnnnn...',
    'ntYtBn.nnnnnnnn.',
    '.nBtBnybbbBBnBtn',
    '..nnnnnnnnnnBtYt',
    '.nnbbBBbbbbnntBn',
    'nBtBnnnnnnnn.nn.',
    'ntYtn........S..',
    '.nnn........sS..',
    '............s...'
  ], { n: '#1d2a30', b: '#3f5866', B: '#587888', t: '#8fb0bc', Y: '#c8dce4', y: '#8fb0bc' });

  /* ─────────────── /DEV-WX ─────────────── */

  /* ─────────────── DEV-CRAFT 生活系統（16 × 16） ─────────────── */
  /* 成品：形態一個輪廓（湯、丸、散、油、酒劑），主性換色（M X N O Q＝暗→亮；顏色與 js/craft_data.js 的 props.col 相同） */
  var CF_TANG = [
    '................',
    '.....w...w......',
    '......w...w.....',
    '.....w...w......',
    '..222222222222..',
    '.2QOOONNNNNXXM2.',
    '.2OONNNNNXXXMM2.',
    '.24NNXXXXMMMM32.',
    '..254444444433..',
    '...5444444433...',
    '....54444332....',
    '.....233332.....',
    '....11111111....',
    '................',
    '................',
    '................'
  ];
  var CF_WAN = [
    '................',
    '................',
    '......XNNX......',
    '.....XNOQNX.....',
    '.....XNNONX.....',
    '.....MXNNXM.....',
    '..XNNXMMMMXNNX..',
    '.XNOQNX..XNOQNX.',
    '.XNNONX..XNNONX.',
    '.MXNNXM..MXNNXM.',
    '..MMMM....MMMM..',
    '...1111..1111...',
    '................',
    '................',
    '................',
    '................'
  ];
  var CF_SAN = [
    '................',
    '.......nn.......',
    '......nttn......',
    '.....ntWWtn.....',
    '....ntWWWWtn....',
    '...ntWWtWWWtn...',
    '..ntWWtttWWWtn..',
    '..nttWtNNtWttn..',
    '...nttNOQNttn...',
    '....nNOQONNn....',
    '...XNOQONNNXX...',
    '..XNNONNNNXXMM..',
    '.XNNNNNXXXXMMMM.',
    '..1MMMMMMMMMM1..',
    '................',
    '................'
  ];
  var CF_YOU = [
    '................',
    '.......bb.......',
    '......bBBb......',
    '.......nn.......',
    '......3445......',
    '......3445......',
    '.....3W4445.....',
    '....3WQOONN5....',
    '...3WQOONNNX5...',
    '...3QONNNNXX5...',
    '...3ONNNNXXM5...',
    '...3NNNNXXMM5...',
    '....3XXXMMM5..N.',
    '.....333333..NOX',
    '..............NX',
    '................'
  ];
  var CF_JIU = [
    '................',
    '.......bb.......',
    '......bBBb......',
    '......nttn......',
    '.....XNNNNX.....',
    '....XNOQNNNXn...',
    'MXXNOQNNNNNNXn..',
    '.MXNOQNNNNNNXXn.',
    '...XNONNNNNXXMn.',
    '...XNNNNNNXXMMn.',
    '...XNNNNNXXMMn..',
    '....XNNNXXMMM...',
    '.....MMMMMMM....',
    '......1111......',
    '................',
    '................'
  ];
  def('cf_tang_zhixue', CF_TANG, {'M':  '#4a1610',  'X':  '#6e2018',  'N':  '#b5382c',  'O':  '#dc6350',  'Q':  '#f3b9a8'});
  def('cf_tang_shengji', CF_TANG, {'M':  '#4a1a24',  'X':  '#7a2c3c',  'N':  '#c25a6c',  'O':  '#e8909c',  'Q':  '#f8d2d6'});
  def('cf_tang_tishen', CF_TANG, {'M':  '#1d3a2c',  'X':  '#2f5a45',  'N':  '#5f9a7a',  'O':  '#93c9a8',  'Q':  '#d6efe0'});
  def('cf_tang_bu', CF_TANG, {'M':  '#4a3410',  'X':  '#7d5f24',  'N':  '#c9a24a',  'O':  '#ecd684',  'Q':  '#faf0c4'});
  def('cf_tang_nuan', CF_TANG, {'M':  '#5a2a0c',  'X':  '#8a4414',  'N':  '#e07a2a',  'O':  '#f4a552',  'Q':  '#fbe0b0'});
  def('cf_tang_liang', CF_TANG, {'M':  '#1c3040',  'X':  '#2f5468',  'N':  '#5f94b0',  'O':  '#94c4d8',  'Q':  '#d8eef6'});
  def('cf_tang_huadu', CF_TANG, {'M':  '#1f3412',  'X':  '#34481f',  'N':  '#64873a',  'O':  '#98b85a',  'Q':  '#dbeab0'});
  def('cf_tang_du', CF_TANG, {'M':  '#1e1426',  'X':  '#3b2a4a',  'N':  '#6d4c80',  'O':  '#a384bc',  'Q':  '#dccbe8'});
  def('cf_tang_ma', CF_TANG, {'M':  '#3a2a14',  'X':  '#6b5030',  'N':  '#a5865a',  'O':  '#cfb488',  'Q':  '#efe2c8'});
  def('cf_tang_mi', CF_TANG, {'M':  '#2c1430',  'X':  '#552a5c',  'N':  '#9a5aa6',  'O':  '#c890d0',  'Q':  '#f0d8f2'});
  def('cf_tang_anshen', CF_TANG, {'M':  '#141c3a',  'X':  '#263466',  'N':  '#4e66a8',  'O':  '#8a9ed4',  'Q':  '#d4dcf2'});
  def('cf_tang_ling', CF_TANG, {'M':  '#3a3628',  'X':  '#6a6450',  'N':  '#b8b090',  'O':  '#e4dcbc',  'Q':  '#fffbe8'});
  def('cf_tang_sha', CF_TANG, {'M':  '#120808',  'X':  '#2e1010',  'N':  '#5a1a1a',  'O':  '#8a2a24',  'Q':  '#c45a48'});
  def('cf_tang_za', CF_TANG, {'M':  '#1c1a16',  'X':  '#3a3630',  'N':  '#6a6458',  'O':  '#9c958a',  'Q':  '#d8cfbd'});
  def('cf_wan_zhixue', CF_WAN, {'M':  '#4a1610',  'X':  '#6e2018',  'N':  '#b5382c',  'O':  '#dc6350',  'Q':  '#f3b9a8'});
  def('cf_wan_shengji', CF_WAN, {'M':  '#4a1a24',  'X':  '#7a2c3c',  'N':  '#c25a6c',  'O':  '#e8909c',  'Q':  '#f8d2d6'});
  def('cf_wan_tishen', CF_WAN, {'M':  '#1d3a2c',  'X':  '#2f5a45',  'N':  '#5f9a7a',  'O':  '#93c9a8',  'Q':  '#d6efe0'});
  def('cf_wan_bu', CF_WAN, {'M':  '#4a3410',  'X':  '#7d5f24',  'N':  '#c9a24a',  'O':  '#ecd684',  'Q':  '#faf0c4'});
  def('cf_wan_nuan', CF_WAN, {'M':  '#5a2a0c',  'X':  '#8a4414',  'N':  '#e07a2a',  'O':  '#f4a552',  'Q':  '#fbe0b0'});
  def('cf_wan_liang', CF_WAN, {'M':  '#1c3040',  'X':  '#2f5468',  'N':  '#5f94b0',  'O':  '#94c4d8',  'Q':  '#d8eef6'});
  def('cf_wan_huadu', CF_WAN, {'M':  '#1f3412',  'X':  '#34481f',  'N':  '#64873a',  'O':  '#98b85a',  'Q':  '#dbeab0'});
  def('cf_wan_du', CF_WAN, {'M':  '#1e1426',  'X':  '#3b2a4a',  'N':  '#6d4c80',  'O':  '#a384bc',  'Q':  '#dccbe8'});
  def('cf_wan_ma', CF_WAN, {'M':  '#3a2a14',  'X':  '#6b5030',  'N':  '#a5865a',  'O':  '#cfb488',  'Q':  '#efe2c8'});
  def('cf_wan_mi', CF_WAN, {'M':  '#2c1430',  'X':  '#552a5c',  'N':  '#9a5aa6',  'O':  '#c890d0',  'Q':  '#f0d8f2'});
  def('cf_wan_anshen', CF_WAN, {'M':  '#141c3a',  'X':  '#263466',  'N':  '#4e66a8',  'O':  '#8a9ed4',  'Q':  '#d4dcf2'});
  def('cf_wan_ling', CF_WAN, {'M':  '#3a3628',  'X':  '#6a6450',  'N':  '#b8b090',  'O':  '#e4dcbc',  'Q':  '#fffbe8'});
  def('cf_wan_sha', CF_WAN, {'M':  '#120808',  'X':  '#2e1010',  'N':  '#5a1a1a',  'O':  '#8a2a24',  'Q':  '#c45a48'});
  def('cf_wan_za', CF_WAN, {'M':  '#1c1a16',  'X':  '#3a3630',  'N':  '#6a6458',  'O':  '#9c958a',  'Q':  '#d8cfbd'});
  def('cf_san_zhixue', CF_SAN, {'M':  '#4a1610',  'X':  '#6e2018',  'N':  '#b5382c',  'O':  '#dc6350',  'Q':  '#f3b9a8'});
  def('cf_san_shengji', CF_SAN, {'M':  '#4a1a24',  'X':  '#7a2c3c',  'N':  '#c25a6c',  'O':  '#e8909c',  'Q':  '#f8d2d6'});
  def('cf_san_tishen', CF_SAN, {'M':  '#1d3a2c',  'X':  '#2f5a45',  'N':  '#5f9a7a',  'O':  '#93c9a8',  'Q':  '#d6efe0'});
  def('cf_san_bu', CF_SAN, {'M':  '#4a3410',  'X':  '#7d5f24',  'N':  '#c9a24a',  'O':  '#ecd684',  'Q':  '#faf0c4'});
  def('cf_san_nuan', CF_SAN, {'M':  '#5a2a0c',  'X':  '#8a4414',  'N':  '#e07a2a',  'O':  '#f4a552',  'Q':  '#fbe0b0'});
  def('cf_san_liang', CF_SAN, {'M':  '#1c3040',  'X':  '#2f5468',  'N':  '#5f94b0',  'O':  '#94c4d8',  'Q':  '#d8eef6'});
  def('cf_san_huadu', CF_SAN, {'M':  '#1f3412',  'X':  '#34481f',  'N':  '#64873a',  'O':  '#98b85a',  'Q':  '#dbeab0'});
  def('cf_san_du', CF_SAN, {'M':  '#1e1426',  'X':  '#3b2a4a',  'N':  '#6d4c80',  'O':  '#a384bc',  'Q':  '#dccbe8'});
  def('cf_san_ma', CF_SAN, {'M':  '#3a2a14',  'X':  '#6b5030',  'N':  '#a5865a',  'O':  '#cfb488',  'Q':  '#efe2c8'});
  def('cf_san_mi', CF_SAN, {'M':  '#2c1430',  'X':  '#552a5c',  'N':  '#9a5aa6',  'O':  '#c890d0',  'Q':  '#f0d8f2'});
  def('cf_san_anshen', CF_SAN, {'M':  '#141c3a',  'X':  '#263466',  'N':  '#4e66a8',  'O':  '#8a9ed4',  'Q':  '#d4dcf2'});
  def('cf_san_ling', CF_SAN, {'M':  '#3a3628',  'X':  '#6a6450',  'N':  '#b8b090',  'O':  '#e4dcbc',  'Q':  '#fffbe8'});
  def('cf_san_sha', CF_SAN, {'M':  '#120808',  'X':  '#2e1010',  'N':  '#5a1a1a',  'O':  '#8a2a24',  'Q':  '#c45a48'});
  def('cf_san_za', CF_SAN, {'M':  '#1c1a16',  'X':  '#3a3630',  'N':  '#6a6458',  'O':  '#9c958a',  'Q':  '#d8cfbd'});
  def('cf_you_zhixue', CF_YOU, {'M':  '#4a1610',  'X':  '#6e2018',  'N':  '#b5382c',  'O':  '#dc6350',  'Q':  '#f3b9a8'});
  def('cf_you_shengji', CF_YOU, {'M':  '#4a1a24',  'X':  '#7a2c3c',  'N':  '#c25a6c',  'O':  '#e8909c',  'Q':  '#f8d2d6'});
  def('cf_you_tishen', CF_YOU, {'M':  '#1d3a2c',  'X':  '#2f5a45',  'N':  '#5f9a7a',  'O':  '#93c9a8',  'Q':  '#d6efe0'});
  def('cf_you_bu', CF_YOU, {'M':  '#4a3410',  'X':  '#7d5f24',  'N':  '#c9a24a',  'O':  '#ecd684',  'Q':  '#faf0c4'});
  def('cf_you_nuan', CF_YOU, {'M':  '#5a2a0c',  'X':  '#8a4414',  'N':  '#e07a2a',  'O':  '#f4a552',  'Q':  '#fbe0b0'});
  def('cf_you_liang', CF_YOU, {'M':  '#1c3040',  'X':  '#2f5468',  'N':  '#5f94b0',  'O':  '#94c4d8',  'Q':  '#d8eef6'});
  def('cf_you_huadu', CF_YOU, {'M':  '#1f3412',  'X':  '#34481f',  'N':  '#64873a',  'O':  '#98b85a',  'Q':  '#dbeab0'});
  def('cf_you_du', CF_YOU, {'M':  '#1e1426',  'X':  '#3b2a4a',  'N':  '#6d4c80',  'O':  '#a384bc',  'Q':  '#dccbe8'});
  def('cf_you_ma', CF_YOU, {'M':  '#3a2a14',  'X':  '#6b5030',  'N':  '#a5865a',  'O':  '#cfb488',  'Q':  '#efe2c8'});
  def('cf_you_mi', CF_YOU, {'M':  '#2c1430',  'X':  '#552a5c',  'N':  '#9a5aa6',  'O':  '#c890d0',  'Q':  '#f0d8f2'});
  def('cf_you_anshen', CF_YOU, {'M':  '#141c3a',  'X':  '#263466',  'N':  '#4e66a8',  'O':  '#8a9ed4',  'Q':  '#d4dcf2'});
  def('cf_you_ling', CF_YOU, {'M':  '#3a3628',  'X':  '#6a6450',  'N':  '#b8b090',  'O':  '#e4dcbc',  'Q':  '#fffbe8'});
  def('cf_you_sha', CF_YOU, {'M':  '#120808',  'X':  '#2e1010',  'N':  '#5a1a1a',  'O':  '#8a2a24',  'Q':  '#c45a48'});
  def('cf_you_za', CF_YOU, {'M':  '#1c1a16',  'X':  '#3a3630',  'N':  '#6a6458',  'O':  '#9c958a',  'Q':  '#d8cfbd'});
  def('cf_jiu_zhixue', CF_JIU, {'M':  '#4a1610',  'X':  '#6e2018',  'N':  '#b5382c',  'O':  '#dc6350',  'Q':  '#f3b9a8'});
  def('cf_jiu_shengji', CF_JIU, {'M':  '#4a1a24',  'X':  '#7a2c3c',  'N':  '#c25a6c',  'O':  '#e8909c',  'Q':  '#f8d2d6'});
  def('cf_jiu_tishen', CF_JIU, {'M':  '#1d3a2c',  'X':  '#2f5a45',  'N':  '#5f9a7a',  'O':  '#93c9a8',  'Q':  '#d6efe0'});
  def('cf_jiu_bu', CF_JIU, {'M':  '#4a3410',  'X':  '#7d5f24',  'N':  '#c9a24a',  'O':  '#ecd684',  'Q':  '#faf0c4'});
  def('cf_jiu_nuan', CF_JIU, {'M':  '#5a2a0c',  'X':  '#8a4414',  'N':  '#e07a2a',  'O':  '#f4a552',  'Q':  '#fbe0b0'});
  def('cf_jiu_liang', CF_JIU, {'M':  '#1c3040',  'X':  '#2f5468',  'N':  '#5f94b0',  'O':  '#94c4d8',  'Q':  '#d8eef6'});
  def('cf_jiu_huadu', CF_JIU, {'M':  '#1f3412',  'X':  '#34481f',  'N':  '#64873a',  'O':  '#98b85a',  'Q':  '#dbeab0'});
  def('cf_jiu_du', CF_JIU, {'M':  '#1e1426',  'X':  '#3b2a4a',  'N':  '#6d4c80',  'O':  '#a384bc',  'Q':  '#dccbe8'});
  def('cf_jiu_ma', CF_JIU, {'M':  '#3a2a14',  'X':  '#6b5030',  'N':  '#a5865a',  'O':  '#cfb488',  'Q':  '#efe2c8'});
  def('cf_jiu_mi', CF_JIU, {'M':  '#2c1430',  'X':  '#552a5c',  'N':  '#9a5aa6',  'O':  '#c890d0',  'Q':  '#f0d8f2'});
  def('cf_jiu_anshen', CF_JIU, {'M':  '#141c3a',  'X':  '#263466',  'N':  '#4e66a8',  'O':  '#8a9ed4',  'Q':  '#d4dcf2'});
  def('cf_jiu_ling', CF_JIU, {'M':  '#3a3628',  'X':  '#6a6450',  'N':  '#b8b090',  'O':  '#e4dcbc',  'Q':  '#fffbe8'});
  def('cf_jiu_sha', CF_JIU, {'M':  '#120808',  'X':  '#2e1010',  'N':  '#5a1a1a',  'O':  '#8a2a24',  'Q':  '#c45a48'});
  def('cf_jiu_za', CF_JIU, {'M':  '#1c1a16',  'X':  '#3a3630',  'N':  '#6a6458',  'O':  '#9c958a',  'Q':  '#d8cfbd'});
  def('yao_tang', CF_TANG, { M: '#1c1a16', X: '#3a3630', N: '#6a6458', O: '#9c958a', Q: '#d8cfbd' });
  def('yao_wan', CF_WAN, { M: '#1c1a16', X: '#3a3630', N: '#6a6458', O: '#9c958a', Q: '#d8cfbd' });
  def('yao_san', CF_SAN, { M: '#1c1a16', X: '#3a3630', N: '#6a6458', O: '#9c958a', Q: '#d8cfbd' });
  def('yao_you', CF_YOU, { M: '#1c1a16', X: '#3a3630', N: '#6a6458', O: '#9c958a', Q: '#d8cfbd' });
  def('yao_jiu', CF_JIU, { M: '#1c1a16', X: '#3a3630', N: '#6a6458', O: '#9c958a', Q: '#d8cfbd' });
  /* 新材料、藥引、水囊、古方殘頁 */
  def('mush_stone', [
    '................',
    '................',
    '.....22222......',
    '...2344a4432....',
    '..23A44aa4432...',
    '.2344a4444a432..',
    '.2222333333222..',
    '....2wWw.2......',
    '....2wWw..23332.',
    '....2wWw.234A432',
    '....2wWw.2333332',
    '..nnnwWwnnn2ww2.',
    '.nbbBBbbbbbnww..',
    'nbBtBbbbbbbbnn..',
    '.nnnnnnnnnnnn...',
    '................'
  ]);
  def('ginger', [
    '................',
    '................',
    '..........kl....',
    '.........klL....',
    '...nn....nnk....',
    '..nBtn..nBtn....',
    '.nBYtBnnBtYBn...',
    '.ntYYtBBtYYtBn..',
    '..nBttYYYttBBnn.',
    '...nBtttttBBtYBn',
    '..nBtYttBBBtYYtn',
    '.ntYtBnnnnBBttBn',
    '.nBBn......nnnn.',
    '..nn............',
    '................',
    '................'
  ]);
  def('mint', [
    '................',
    '.......kk.......',
    '......kLLk......',
    '......kLlk......',
    '...kk..kk..kk...',
    '..kLLk.kk.kLLk..',
    '.kLLlkkkkkkLllk.',
    '.klllk.kk.klllk.',
    '..kkk..kk..kkk..',
    '....kk.kk.kk....',
    '...kLLkkkkLLk...',
    '...kLlk.kkllk...',
    '....kk..kk.kk...',
    '........kk......',
    '........kk......',
    '................'
  ]);
  def('ye_vine', [
    '..............W.',
    '.............WS.',
    '..vv..........W.',
    '.vPpv...........',
    '..vpPv..vv......',
    '...vpPvvPpv.....',
    '....vppPpv......',
    '.....vPpPv......',
    '....vpvvpPv.....',
    '...vPv..vpPv....',
    '...vpv...vpPv...',
    '....vpvvvPpv....',
    '.....vpPPpv.....',
    '......vppv..kk..',
    '.......vv..klk..',
    '............k...'
  ]);
  def('ghost_mush', [
    '................',
    '.....aaaaaa.....',
    '...aAWWWWWWAa...',
    '..aAWWWWWWWWAa..',
    '.aAW00WWWW00WAa.',
    '.aAWW0WWWW0WWAa.',
    '.aAWWWW00WWWWAa.',
    '..aaAW0000WAaa..',
    '....aaaaaaaa....',
    '......aWWa......',
    '......aWAa......',
    '......aWAa......',
    '.....aWWAAa.....',
    '...qqqqqqqqqq...',
    '..qkqqkqqqkqqq..',
    '................'
  ]);
  def('mafei', [
    '................',
    '......Y..Y......',
    '...Y.YyYYyY.Y...',
    '....YyFFFFyY....',
    '..YyyFffffFyyY..',
    '...YFffooffFY...',
    '.YyFffoeeofffyY.',
    '...YFffooffFY...',
    '..YyyFffffFyyY..',
    '....YyFFFFyY....',
    '...Y.YyYYyY.Y...',
    '.......kk.......',
    '......kLk.kk....',
    '.......kkkLk....',
    '........kk......',
    '................'
  ]);
  def('snake_skin', [
    '................',
    '................',
    '.....AAAAAA.....',
    '...AAwWwWwWAA...',
    '..AwWAAAAAAwWA..',
    '.AwWA......AwWA.',
    '.AWA..AAAA..AWA.',
    '.AwA.AwWwA..AwA.',
    '.AWA.AWAAA.AWwA.',
    '.AwWA.AAA.AwWA..',
    '..AwWAAAAAwWA...',
    '...AAwWwWwAA....',
    '.....AAAAAwA....',
    '.........AwWA...',
    '..........AAA...',
    '................'
  ]);
  def('beast_gall', [
    '................',
    '.........nn.....',
    '........nBn.....',
    '........nn......',
    '.......jj.......',
    '......jggj......',
    '.....jgGGgj.....',
    '....jgGWGggj....',
    '...jgGGggggjj...',
    '...jgggggggjj...',
    '...jggggggjjk...',
    '....jggggjjjk...',
    '.....jjjjjkk....',
    '......kkkkk.....',
    '................',
    '................'
  ]);
  def('snow_herb', [
    '.......W........',
    '......WSW.......',
    '...W...W...W....',
    '..WSW..s..WSW...',
    '...Ws.sSs.sW....',
    '....sSWWWSs.....',
    '..W..sSWSs..W...',
    '.WSWsSssssSsWSW.',
    '..WSs.sSs.sSW...',
    '....s..s..s.....',
    '.....s.s.s......',
    '......sss.......',
    '.......s........',
    '....WWWWWWWW....',
    '...WSSSSSSSSW...',
    '................'
  ]);
  def('red_zhi', [
    '................',
    '................',
    '....dddddddd....',
    '..ddRRRRrrrrdd..',
    '.dRWRRrrrrrrrrd.',
    '.dRRrrdddrrrrrd.',
    '.drrdd...ddrrdd.',
    '..ddo.....oddd..',
    '...o.dddd..o....',
    '...odRRrrdo.....',
    '...drrrrrrd.....',
    '....ddoodd......',
    '..nnnnoonnnnnn..',
    '.nbbBBbbbbbbbbn.',
    'nbBtBbbbbbbbbbbn',
    '.nnnnnnnnnnnnnn.'
  ]);
  def('mist_orchid', [
    '................',
    '.......PP.......',
    '......PWWP......',
    '..PP..PWPP..PP..',
    '.PWWPPpPPpPPWWP.',
    '.PPWPpPRRpPpWPP.',
    '..PPpPRrrRPpPP..',
    '....PpRrrRpP....',
    '.....PPRRPP.....',
    '......pPPp......',
    '.......kk.......',
    '.......kk.......',
    '....ii.kk..ii...',
    '..iimiikkiimii..',
    '.imiiimiiimiiim.',
    '................'
  ]);
  def('bone_dust', [
    '................',
    '................',
    '................',
    '................',
    '.......W........',
    '......WwW.......',
    '.....WwWwW......',
    '....WwWwwwW.....',
    '...WwWwwwwwA....',
    '..wWwwwwwwAAA...',
    '.2222222222222..',
    '.25555444443332.',
    '..255444443332..',
    '...2222222222...',
    '................',
    '................'
  ]);
  def('wine', [
    '................',
    '......nnnn......',
    '.....nBtBBn.....',
    '......nnnn......',
    '.....eccccce....',
    '....eCcccccce...',
    '...eCCcrrrccce..',
    '...eCcrRWrccce..',
    '...eCcrrrrccce..',
    '...eccrrrrccce..',
    '...ecccccccccee.',
    '....eccccccceee.',
    '.....eeeeeeeee..',
    '......1111111...',
    '................',
    '................'
  ]);
  def('honey', [
    '................',
    '......nnnn......',
    '.....nBttBn.....',
    '....nnnnnnnn....',
    '....nYYYyyon....',
    '...5WwwwwwwW5...',
    '..5WwwwwwwwwW5..',
    '..5wwYwwwwww45..',
    '..5wwYwwwww445..',
    '..5wwyYwwww445..',
    '..5wwwYwww4445..',
    '...5wwyww4445...',
    '....55oy5555....',
    '.......yY.......',
    '........o.......',
    '................'
  ]);
  def('veg_oil', [
    '................',
    '.......nn.......',
    '......nBBn......',
    '.......tt.......',
    '.......55.......',
    '......5WW5......',
    '.....5WYYo5.....',
    '....5WYYyyo5....',
    '....5YYyyyo5....',
    '....5Yyyyoo5....',
    '....5yyyooo5....',
    '....5yyoooo5....',
    '.....5oooo5.....',
    '......5555......',
    '................',
    '................'
  ]);
  def('waterskin', [
    '................',
    '.......nn.......',
    '......nBBn......',
    '.......tt.......',
    '......tttt......',
    '.....nbbbbn.....',
    '....nbBBBbbn....',
    '...nbBttBbbbn...',
    '...nbBtBbbbbn...',
    '...nbBBbbbbbn...',
    '...nbbbbbbbbn...',
    '...nbbbbbbbnn...',
    '....nbbbbbbn....',
    '.....nnnnnn.....',
    '......SsS.......',
    '.......S........'
  ]);
  def('gu_page', [
    '................',
    '..tttttttttt....',
    '..tBBBBBBBBtt...',
    '..tBtttttttBt...',
    '..tBtrrtbbtBtt..',
    '..tBttttttttBt..',
    '..tBtbbbtrrtBt..',
    '..tBttttttttBt..',
    '..tBtrrtbbbtt...',
    '..tBtttttttt....',
    '..tBtbbtrt......',
    '..tBttttt.......',
    '..tBBtt.........',
    '..ttt...........',
    '................',
    '................'
  ]);
  /* ─────────────── /DEV-CRAFT ─────────────── */

  /* ─────────────── DEV-CRAFT2 烹食與打造（16 × 16） ─────────────── */
  /* 食物成品：工法一個輪廓（烤＝串燒、煮＝陶碗湯、燻＝掛條、醃＝陶罈），主味性換色（顏色與 js/craft_cook.js 的 props.col 相同） */
  var CK_KAO = [
    '................',
    '..............t.',
    '.............tb.',
    '..........MXXb..',
    '.........MNOQX..',
    '.........XNNOX..',
    '......MXXMXNXM..',
    '.....MNOQX.MM...',
    '.....XNNOX......',
    '..MXXMXNXM......',
    '.MNOQX.MM.......',
    '.XNNOX..........',
    '.MXNXM..........',
    '.bMMM...........',
    'tb..............',
    '................'
  ];
  var CK_TANG = [
    '................',
    '.....w....w.....',
    '......w....w....',
    '.....w....w.....',
    '.nnnnnnnnnnnnnn.',
    'nQOONNNNNNXXXMMn',
    'nBOONNNNNXXXMMbn',
    '.nBBBBBBBBBBbbn.',
    '.nBtBBBBBBBbbbn.',
    '..nBBBBBBBbbbn..',
    '...nbBBBBbbbn...',
    '....nnbbbbnn....',
    '.....nnnnnn.....',
    '....11111111....',
    '................',
    '................'
  ];
  var CK_XUN = [
    '................',
    '.nbbbbbbbbbbbbn.',
    '..t...t....t....',
    '.MXM.MXM..MXM...',
    '.XQX.XOX..XQX...',
    '.XOX.XNX..XOX...',
    '.XNX.XNX..XNX...',
    '.XNX.XNX..XNX...',
    '.XNX.MXM..XNX...',
    '.MXM......XNX...',
    '..........MXM...',
    '................',
    '....q.....q.....',
    '...q.q...q.q....',
    '..a...a.a...a...',
    '................'
  ];
  var CK_YAN = [
    '................',
    '......tttt......',
    '.....tWWWtt.....',
    '......nnnn......',
    '.....nbbbbn.....',
    '....nBBBBbbn....',
    '...nBBBBBBbbn...',
    '...nQOONNNXMn...',
    '...nONNNNXXMn...',
    '...nBBBBBBbbn...',
    '...nBtBBBBbbn...',
    '....nBBBBbbn....',
    '.....nbbbbn.....',
    '.....111111.....',
    '................',
    '................'
  ];
  def('cf_ck_kao_bao', CK_KAO, {'M': '#40291a', 'X': '#75502f', 'N': '#a57a4a', 'O': '#cfa878', 'Q': '#f3ecdb'});
  def('cf_ck_kao_nuan', CK_KAO, {'M': '#5a2a0c', 'X': '#8a4414', 'N': '#e07a2a', 'O': '#f4a552', 'Q': '#fbe0b0'});
  def('cf_ck_kao_liang', CK_KAO, {'M': '#1c3040', 'X': '#2f5468', 'N': '#5f94b0', 'O': '#94c4d8', 'Q': '#d8eef6'});
  def('cf_ck_kao_bu', CK_KAO, {'M': '#4a3410', 'X': '#7d5f24', 'N': '#c9a24a', 'O': '#ecd684', 'Q': '#faf0c4'});
  def('cf_ck_kao_xian', CK_KAO, {'M': '#1f3412', 'X': '#34481f', 'N': '#64873a', 'O': '#98b85a', 'Q': '#dbeab0'});
  def('cf_ck_kao_ni', CK_KAO, {'M': '#3a2a14', 'X': '#6b5030', 'N': '#a5865a', 'O': '#cfb488', 'Q': '#efe2c8'});
  def('cf_ck_kao_za', CK_KAO, {'M': '#1c1a16', 'X': '#3a3630', 'N': '#6a6458', 'O': '#9c958a', 'Q': '#d8cfbd'});
  def('cf_ck_tang_bao', CK_TANG, {'M': '#40291a', 'X': '#75502f', 'N': '#a57a4a', 'O': '#cfa878', 'Q': '#f3ecdb'});
  def('cf_ck_tang_nuan', CK_TANG, {'M': '#5a2a0c', 'X': '#8a4414', 'N': '#e07a2a', 'O': '#f4a552', 'Q': '#fbe0b0'});
  def('cf_ck_tang_liang', CK_TANG, {'M': '#1c3040', 'X': '#2f5468', 'N': '#5f94b0', 'O': '#94c4d8', 'Q': '#d8eef6'});
  def('cf_ck_tang_bu', CK_TANG, {'M': '#4a3410', 'X': '#7d5f24', 'N': '#c9a24a', 'O': '#ecd684', 'Q': '#faf0c4'});
  def('cf_ck_tang_xian', CK_TANG, {'M': '#1f3412', 'X': '#34481f', 'N': '#64873a', 'O': '#98b85a', 'Q': '#dbeab0'});
  def('cf_ck_tang_ni', CK_TANG, {'M': '#3a2a14', 'X': '#6b5030', 'N': '#a5865a', 'O': '#cfb488', 'Q': '#efe2c8'});
  def('cf_ck_tang_za', CK_TANG, {'M': '#1c1a16', 'X': '#3a3630', 'N': '#6a6458', 'O': '#9c958a', 'Q': '#d8cfbd'});
  def('cf_ck_xun_bao', CK_XUN, {'M': '#40291a', 'X': '#75502f', 'N': '#a57a4a', 'O': '#cfa878', 'Q': '#f3ecdb'});
  def('cf_ck_xun_nuan', CK_XUN, {'M': '#5a2a0c', 'X': '#8a4414', 'N': '#e07a2a', 'O': '#f4a552', 'Q': '#fbe0b0'});
  def('cf_ck_xun_liang', CK_XUN, {'M': '#1c3040', 'X': '#2f5468', 'N': '#5f94b0', 'O': '#94c4d8', 'Q': '#d8eef6'});
  def('cf_ck_xun_bu', CK_XUN, {'M': '#4a3410', 'X': '#7d5f24', 'N': '#c9a24a', 'O': '#ecd684', 'Q': '#faf0c4'});
  def('cf_ck_xun_xian', CK_XUN, {'M': '#1f3412', 'X': '#34481f', 'N': '#64873a', 'O': '#98b85a', 'Q': '#dbeab0'});
  def('cf_ck_xun_ni', CK_XUN, {'M': '#3a2a14', 'X': '#6b5030', 'N': '#a5865a', 'O': '#cfb488', 'Q': '#efe2c8'});
  def('cf_ck_xun_za', CK_XUN, {'M': '#1c1a16', 'X': '#3a3630', 'N': '#6a6458', 'O': '#9c958a', 'Q': '#d8cfbd'});
  def('cf_ck_yan_bao', CK_YAN, {'M': '#40291a', 'X': '#75502f', 'N': '#a57a4a', 'O': '#cfa878', 'Q': '#f3ecdb'});
  def('cf_ck_yan_nuan', CK_YAN, {'M': '#5a2a0c', 'X': '#8a4414', 'N': '#e07a2a', 'O': '#f4a552', 'Q': '#fbe0b0'});
  def('cf_ck_yan_liang', CK_YAN, {'M': '#1c3040', 'X': '#2f5468', 'N': '#5f94b0', 'O': '#94c4d8', 'Q': '#d8eef6'});
  def('cf_ck_yan_bu', CK_YAN, {'M': '#4a3410', 'X': '#7d5f24', 'N': '#c9a24a', 'O': '#ecd684', 'Q': '#faf0c4'});
  def('cf_ck_yan_xian', CK_YAN, {'M': '#1f3412', 'X': '#34481f', 'N': '#64873a', 'O': '#98b85a', 'Q': '#dbeab0'});
  def('cf_ck_yan_ni', CK_YAN, {'M': '#3a2a14', 'X': '#6b5030', 'N': '#a5865a', 'O': '#cfb488', 'Q': '#efe2c8'});
  def('cf_ck_yan_za', CK_YAN, {'M': '#1c1a16', 'X': '#3a3630', 'N': '#6a6458', 'O': '#9c958a', 'Q': '#d8cfbd'});
  def('food_kao', CK_KAO, {'M': '#40291a', 'X': '#75502f', 'N': '#a57a4a', 'O': '#cfa878', 'Q': '#f3ecdb'});
  def('food_tang', CK_TANG, {'M': '#40291a', 'X': '#75502f', 'N': '#a57a4a', 'O': '#cfa878', 'Q': '#f3ecdb'});
  def('food_xun', CK_XUN, {'M': '#40291a', 'X': '#75502f', 'N': '#a57a4a', 'O': '#cfa878', 'Q': '#f3ecdb'});
  def('food_yan', CK_YAN, {'M': '#1f3412', 'X': '#34481f', 'N': '#64873a', 'O': '#98b85a', 'Q': '#dbeab0'});
  /* 行腳鍋：黑鐵小鍋、提把 */
  def('pot_walk', [
    '................',
    '.....222222.....',
    '....2......2....',
    '...2........2...',
    '..3..........3..',
    '.0555555555440..',
    '.0544444433320..',
    '.03444443332220.',
    '..0333332222210.',
    '..0233322222110.',
    '...02222221110..',
    '....00111100....',
    '.....000000.....',
    '................',
    '................',
    '................'
  ]);
  /* 醬：小陶罐、深色醬面、木匙 */
  def('jiang', [
    '................',
    '..........n.....',
    '.........nb.....',
    '........nb......',
    '...nnnnnbnnn....',
    '..nvvvpvvvvvn...',
    '..nBvvvvvvvbn...',
    '...nBBBBBBbn....',
    '...nBtBBBBbn....',
    '...nBBBBBbbn....',
    '...nBBBBbbbn....',
    '....nbbbbbn.....',
    '....111111......',
    '................',
    '................',
    '................'
  ], {'v': '#3a1a0c', 'p': '#6e3a18'});
  /* 野菜：一把綠葉，草繩捆 */
  def('ye_cai', [
    '................',
    '.....L...L......',
    '....LlL.LlL..L..',
    '...LllkLllk.LlL.',
    '...lLlkllLklllk.',
    '....lllkLlklLk..',
    '.....klLlklkk...',
    '......kllkkk....',
    '.......ttt......',
    '.......kgk......',
    '.......kgk......',
    '......kg.gk.....',
    '......k...k.....',
    '................',
    '................',
    '................'
  ]);
  /* 河魚：銀藍身、尾鰭 */
  def('river_fish', [
    '................',
    '................',
    '................',
    '.....uuuuu......',
    '...uuSSSSSzu..u.',
    '..uSSWSSSszzuuSu',
    '.uS0SSSSsszzzSsu',
    '.uSSSSSSsszzzssu',
    '..usSssSsszzuuzu',
    '...uussssszu..u.',
    '.....uuuuuu.....',
    '................',
    '................',
    '................',
    '................',
    '................'
  ]);
  /* 異獸肉：大塊紫紅肉、粗骨 */
  def('beast_meat', [
    '................',
    '.......mmmmm....',
    '.....mmiiRiim...',
    '....miiWiiiiim..',
    '...miiWiiiiwiim.',
    '...miiiiiiwWwim.',
    '...miiiiiiiwiim.',
    '...mmiiiiiiiimm.',
    '...mWmmiiiiimm..',
    '..mwWwmmmmmm....',
    '..1wW1..........',
    '.1wW1...........',
    '1wW1............',
    '1WWw1...........',
    '.111............',
    '................'
  ]);
  /* 硬木：一截深色硬木、年輪 */
  def('wood_hard', [
    '................',
    '................',
    '..........nnn...',
    '........nnbBbn..',
    '......nnbbBtBbn.',
    '....nnbbbbBbBbn.',
    '..nnbbbbbbbBbn..',
    '.nBbbbbbbbbnn...',
    'nBtBnbbbbnn.....',
    'nBbtBnbnn.......',
    'nbBbbnn.........',
    '.nnnn...........',
    '................',
    '................',
    '................',
    '................'
  ], {'b': '#4a2e1a', 'B': '#7a5432', 't': '#a57a4a'});
  /* 獸筋：一捲米白色的筋 */
  def('sinew', [
    '................',
    '................',
    '.....tttttt.....',
    '...ttWWwwwwtt...',
    '..tWWttttttwwt..',
    '..tWt......twt..',
    '..twt..tt..twt..',
    '..twt.tWwt.twt..',
    '..twt.twt..twt..',
    '..twwt....twwt..',
    '...twwwwwwwwt...',
    '....ttttttttw...',
    '.............w..',
    '..............t.',
    '................',
    '................'
  ]);
  /* 銀砂：一小堆閃亮銀砂 */
  def('silver_sand', [
    '................',
    '................',
    '................',
    '................',
    '.......9........',
    '......545.......',
    '.....54W45......',
    '....5W4544W5....',
    '...54454W4453...',
    '..5W445444W453..',
    '..4544W4454433..',
    '.344544444W4433.',
    '.33333333333333.',
    '................',
    '................',
    '................'
  ]);
  /* 隕鐵：黑紅坑洞、帶火光的天石 */
  def('meteor', [
    '..........F.....',
    '.........f......',
    '......00000.....',
    '....00222d100...',
    '...0223322d11...',
    '..022Rd22221d0..',
    '..02dEd222d210..',
    '.0222d22322d210.',
    '.0232222222d110.',
    '.02222d2E2d2110.',
    '.0122222d222110.',
    '..01122222111d..',
    '...001111110....',
    '.....000000.....',
    '................',
    '................'
  ]);
  /* 礦鎬：彎鐵鎬頭橫在木柄上端 */
  def('pickaxe', [
    '................',
    '.....55555......',
    '...55WWWW444....',
    '..54.....nn44...',
    '.54......nb.442.',
    '.4......nb...42.',
    '.4.....nb.....2.',
    '......nb........',
    '.....nb.........',
    '....nb..........',
    '...nb...........',
    '..nb............',
    '.nb.............',
    '.n..............',
    '................',
    '................'
  ]);
  /* 捕獸夾：俯看張開的鐵齒圈、踏板、鏈子 */
  def('trap', [
    '................',
    '....3333333.....',
    '...35.5.5.53....',
    '..35.......53...',
    '..34.......43...',
    '..3...222...3...',
    '..2..25542..2...',
    '..24..2222.42...',
    '..23.......32...',
    '...23.4.4.32....',
    '....2222222.....',
    '.......2........',
    '......3.3.......',
    '.......2........',
    '......3.3.......',
    '................'
  ]);
  /* 獸血：塞住的小瓶，暗紅血 */
  def('beast_blood', [
    '................',
    '.......nn.......',
    '......nBBn......',
    '.......44.......',
    '......3445......',
    '......3445......',
    '.....3W4445.....',
    '....3WmiimR5....',
    '...3WiiiiimR5...',
    '...3RiiiimmR5...',
    '...3iiiimmmm5...',
    '...3iiimmmmm5...',
    '....3mmmmmm5....',
    '.....333333.....',
    '................',
    '................'
  ]);
  /* 雪水：皮囊口冒寒氣，淡藍冰晶 */
  def('snow_water', [
    '................',
    '......W..W......',
    '.....W.SS.W.....',
    '.......SS.......',
    '......nttn......',
    '.....nSSSSn.....',
    '....nSWWSSsn....',
    '...nSWSSSSssn...',
    '...nSSSSSssszn..',
    '...nSSSSssszzn..',
    '...nsSSssszzzn..',
    '....nsssszzzn...',
    '.....nnnnnnn....',
    '................',
    '................',
    '................'
  ]);
  /* ─────────────── /DEV-CRAFT2 ─────────────── */

  /* ─────────────── DEV-MAGIC-d 禁術（16 × 16）：三個禁術、四張徵兆牌 ─────────────── */
  /* 霧焚：從底下往上燒的一團紅霧，中心發白 */
  def('sp_wufen', [
    '................',
    '.......E........',
    '......EiE....E..',
    '..E...iRi...Ei..',
    '..iE.iRRRi..i...',
    '...iiRRERRii..E.',
    '.E..iRREERRi.ii.',
    '.iiiRREEEERRii..',
    '..iRREEWWEERRi..',
    '.iRREEWWWWEERRi.',
    '.iRREEWWWWEERRi.',
    '..iRREEEEEERRi..',
    '..miRRRRRRRRim..',
    '...mmiiiiiiimm..',
    '.....mmmmmmm....',
    '................'
  ]);
  /* 斷霧掌：張開的手掌，掌心透出紅霧往右噴 */
  def('sp_duanwu', [
    '................',
    '...h.h.h........',
    '..hHhHhHh.......',
    '..hHhHhHh.h.....',
    '..hHhHhHhhHx....',
    '..hHHHHHHHhx....',
    '..hHHHiiHHx..E..',
    '..hHHiEEiHx.iE..',
    '..xhHiEEiHxiEEi.',
    '...xhHiiHxiEEi..',
    '...xxhHHhx.iE...',
    '....xxhhx..E....',
    '.....nbbn.......',
    '.....nbbn.......',
    '.....nnnn.......',
    '................'
  ]);
  /* 還魂霧：一圈往上捲的白霧，裹著一點紅火（拉回來的那口氣） */
  def('sp_huanhun', [
    '................',
    '.....SSSSS......',
    '...SSW....SS....',
    '..SW........S...',
    '..S...sss....S..',
    '.S...s...s...S..',
    '.S..s..ii.s..S..',
    '.S..s.iERi.s.S..',
    '.S..s.iEEi.s.S..',
    '.S...s.ii..s.S..',
    '..S...s...s.S...',
    '..S....sss.Sz...',
    '...S......Sz....',
    'z...SSSSSSz.....',
    '.zz.............',
    '................'
  ]);
  /* 徵兆：手發黑（紫黑的手，透著紅筋） */
  def('om_black', [
    '................',
    '....v.v.v.......',
    '...vPvPvPv......',
    '...vPvpvpv.v....',
    '...vPvpvpvvPv...',
    '...vPpppppppv...',
    '...vPppppppv....',
    '...vppiipppv....',
    '...vpppiippv....',
    '....vpppipv.....',
    '....vpppppv.....',
    '.....vvvvv......',
    '.....nbbbn......',
    '.....nbbbn......',
    '.....nnnnn......',
    '................'
  ]);
  /* 徵兆：抬不過肩（舉到一半被一道紅線擋住，往下垂） */
  def('om_stiff', [
    '................',
    '.rRRRRRRRRRRRRr.',
    '.dddddddddddddd.',
    '................',
    '....h.h.h.......',
    '...hHhHhHh......',
    '...hHhHhHhhx....',
    '...hHHHHHHhx....',
    '...xhHHHHhx..4..',
    '....xhHHhx...4..',
    '.....nbbn..4.4.4',
    '.....nbbn...444.',
    '.....nbbn....4..',
    '.....nbbn.......',
    '.....nbbn.......',
    '.....nnnn.......'
  ]);
  /* 手廢了：纏著布、垂著的手 */
  def('om_dead', [
    '................',
    '......nbbn......',
    '......nbbn......',
    '......nbbn......',
    '.....4wwww4.....',
    '....4wWWWWw4....',
    '....wWw44Www....',
    '....4wwWwww4....',
    '....wWWw4WWw....',
    '....4w4wWwr4....',
    '....wwWW4wrw....',
    '....4wwwww44....',
    '.....4wWw44.....',
    '......4w44......',
    '.......44.......',
    '................'
  ]);
  /* 失味：舌頭上打一個叉 */
  def('om_taste', [
    '................',
    '..4.........4...',
    '...4.......4....',
    '....4ddddd4.....',
    '...drR4rr4Rrd...',
    '..drRRr44rrRrd..',
    '..drRrr44rrrrd..',
    '..drrr4rr4rrrd..',
    '..drr4rrrr4rrd..',
    '...dr4rdrr4rd...',
    '...d4rrdrrr4d...',
    '...4drrdrrrd4...',
    '..4..drrrrd..4..',
    '......dddd......',
    '................',
    '................'
  ]);
  /* ─────────────── /DEV-MAGIC-d ─────────────── */

  /* ─────────────── DEV-FIX-PLAY：製符的投料（物品 id 直接當圖示 id） ─────────────── */
  /* 黃紙：三張裁好的黃紙錯開疊著，最上面一張是亮黃、底下兩張露出邊 */
  def('huangzhi', [
    '................',
    '.oooooooooo.....',
    '.oWWWWWWWWo.....',
    '.oWYYYYYYyooo...',
    '.oWYYYYYYyoyo...',
    '.oWYYYYYYyoyooo.',
    '.oWYYYYYYyoyoyo.',
    '.oWYYYYYYyoyoyo.',
    '.oWYYYYYYyoyoyo.',
    '.oWyyyyyyyoyoyo.',
    '.ooooooooooyoyo.',
    '...oyyyyyyyyoyo.',
    '...ooooooooooyo.',
    '.....oyyyyyyyyo.',
    '.....oooooooooo.',
    '................'
  ]);
  /* 朱砂：淺碟裡一堆研好的紅粉，碟旁兩粒還沒研的砂 */
  def('zhusha', [
    '................',
    '................',
    '................',
    '................',
    '.......R........',
    '......RRr.......',
    '.....RRrrr......',
    '....RRrrrrd.....',
    '...RrrrrrrdR....',
    '.4dddddddddd2...',
    '.455555555442...',
    '..4555555442.Rd.',
    '...22222222.Rdd.',
    '................',
    '................',
    '................'
  ]);



  /* ───────────────────────── runtime ───────────────────────── */

  var hasOwn = Object.prototype.hasOwnProperty;
  function own(id) { return hasOwn.call(ICONS, id); }

  function colourOf(icon, ch) {
    if (icon.pal && hasOwn.call(icon.pal, ch)) return icon.pal[ch];
    if (hasOwn.call(PAL, ch)) return PAL[ch];
    return null;
  }

  function build() {
    if (typeof document === 'undefined' || !document.createElement) return;
    var canvas = document.createElement('canvas');
    if (!canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var css = [];
    for (var i = 0; i < ORDER.length; i++) {
      var id = ORDER[i];
      var icon = ICONS[id];
      var n = icon.size;
      canvas.width = n;
      canvas.height = n; // also clears the canvas
      for (var y = 0; y < n; y++) {
        var row = icon.rows[y] || '';
        for (var x = 0; x < n; x++) {
          var ch = row.charAt(x);
          if (!ch || ch === '.') continue;
          var col = colourOf(icon, ch);
          if (!col) continue;
          ctx.fillStyle = col;
          ctx.fillRect(x, y, 1, 1);
        }
      }
      var url;
      try { url = canvas.toDataURL('image/png'); } catch (e) { return; }
      css.push('.ic-' + id + '{background-image:url(' + url + ')}');
    }
    var style = document.getElementById ? document.getElementById('shl-icons-more') : null;
    if (!style) {
      style = document.createElement('style');
      style.id = 'shl-icons-more';
      (document.head || document.documentElement).appendChild(style);
    }
    style.textContent = css.join('\n');
  }

  /* extend the registry: our ids first, everything else falls through */
  var base = root.SHL_ICONS;
  if (!base || typeof base !== 'object') base = {};
  function baseCall(name, id, fallback) {
    try {
      if (typeof base[name] === 'function') return base[name](id);
    } catch (e) { /* fall through */ }
    return fallback;
  }

  var api = {};
  for (var k in base) if (hasOwn.call(base, k)) api[k] = base[k]; // keep any extras a previous script added

  api.has = function (id) { return own(id) || !!baseCall('has', id, false); };
  api.list = function () {
    var out = baseCall('list', undefined, []);
    out = (out && out.slice) ? out.slice() : [];
    var seen = {}, i;
    for (i = 0; i < out.length; i++) seen[out[i]] = true;
    for (i = 0; i < ORDER.length; i++) if (!seen[ORDER[i]]) out.push(ORDER[i]);
    return out;
  };
  api.size = function (id) { return own(id) ? ICONS[id].size : (baseCall('size', id, 0) || 0); };
  /* debug / tests: raw grid + resolved palette for one icon */
  api.raw = function (id) {
    if (!own(id)) return baseCall('raw', id, null) || null;
    var icon = ICONS[id], pal = {}, c;
    for (c in PAL) if (hasOwn.call(PAL, c)) pal[c] = PAL[c];
    if (icon.pal) for (c in icon.pal) if (hasOwn.call(icon.pal, c)) pal[c] = icon.pal[c];
    return { rows: icon.rows.slice(), palette: pal, size: icon.size };
  };

  root.SHL_ICONS = api;

  try { build(); } catch (e) { /* icons are decorative; never break the game */ }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
