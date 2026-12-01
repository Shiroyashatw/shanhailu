/* 《山海錄》DEV-ART2-c 輿圖立牌與趕路小人的像素格（SPEC-ART2 5.3、5.4、6.4；照 shanhai-pixel-art 手寫）。
 * 跟 js/icons*.js 同一套格式（一字元一像素、'.' 透明、字元查 PAL），但立牌不是正方形：每張自己的寬高（列數＝高，最長一列＝寬），
 * 列尾的透明可以省略（載入時補 '.'）。光從左上來；輪廓用煤黑 1，不用純黑，放在宣紙上才壓得住。
 * N＝窗：白天是暗的，夜裡點亮（canvas(id, { night: true })）。
 * 對外：SHL_STAND.canvas(id, opt) 立牌畫布；artFor(節點 id) 該點用哪一張；fig(方向, 幀, 提燈) 小人一幀（方向 0 下 1 左 2 右 3 上；幀 0 站、1、2 跨步）；
 *   figUrl(...) 同一幀的 data URL（沒有 WebGL 時 DOM 小人用）；size(id) [寬, 高]；list() 全部 id。
 * 只用 Canvas 2D，不靠 PixiJS；沒有 WebGL 也載得起來。 */
'use strict';

(function () {
  var PAL = {
    '0': '#0d0c0a', '1': '#2b2723', '2': '#4b4640', '3': '#736d64', '4': '#9c958a', '5': '#c6bfb1', 'w': '#d8cfbd', 'W': '#f3ecdb',
    'd': '#6e2018', 'r': '#b5382c', 'R': '#dc6350', 'j': '#2f5a45', 'g': '#5f9a7a', 'G': '#93c9a8', 'k': '#34481f', 'l': '#64873a', 'L': '#98b85a',
    'o': '#7d5f24', 'y': '#c9a24a', 'Y': '#ecd684', 'n': '#40291a', 'b': '#75502f', 'B': '#a57a4a', 't': '#cfa878', 'v': '#3b2a4a', 'p': '#6d4c80', 'P': '#a384bc',
    'e': '#6b3a1f', 'c': '#b26a3a', 'C': '#dd9a5e', 'f': '#e07a2a', 'F': '#f4c552', 'u': '#2a3944', 'z': '#3f5866', 's': '#587888', 'S': '#8fb0bc',
    'q': '#3f443a', 'a': '#6f7566', 'A': '#a3a894', 'x': '#8a5a3e', 'h': '#c08f6a', 'H': '#e0b48c', 'm': '#3a1014', 'i': '#8c2230', 'E': '#f2543a', '9': '#fffbea',
    'N': '#2b2723',                       // 窗：白天暗
  };
  var NIGHT = { 'N': '#f4c552' };         // 夜裡窗亮
  var ART = {};
  function def(id, rows, pal) { var w = 0; rows.forEach(function (r) { w = Math.max(w, r.length); }); ART[id] = { rows: rows.map(function (r) { return r + new Array(w - r.length + 1).join('.'); }), w: w, h: rows.length, pal: pal || null }; }

  // ---------------- 灰窯原 15 區（灰窯鎮的鎮、驛站、軍營、關、藥林、礦、沼、古窯、祭窟、古塚、獸徑、營地、裂口、鴉巢、岔口） ----------------
  // 鎮：兩棟瓦房、石灰窯的磚煙囪冒白煙（灰窯鎮）
  def('st_town', [
    '...................A5A',
    '..................A555A',
    '...................A5A',
    '....................1cc1',
    '....................1Cc1',
    '....................1cc1',
    '...1111111111.......1Cc1',
    '..1SSSSSSSSSS1......1cc1',
    '.1sSsSsSsSsSss1.....1Cc1',
    '1sssssssssssszz1....1cc1',
    'u1zzzzzzzzzzzz1u..11111111',
    '.bnnnnnnnnnnnnb..1SSSSSSSS1',
    '.wWwwwwwwwwwww3.1sSsSsSsSzz1',
    '.wWNNwwbbwwNNw3.u1zzzzzzzz1u',
    '.wWNNwwbnwwNNw3...bnnnnnnb',
    '.wWwwwwbnwwwww3...wWwwwww3',
    '.wwwwwwbnwwwww3...wNNwbbw3',
    '.333333bn333333...wNNwbnw3',
    '.aqqqaqqqqaqqqqaq.33333n33',
    '..aqqaqqqaqqqaqqqqaqqqaqqa',
  ]);
  // 驛站：一棟屋、旗杆上一面朱旗、門前拴馬的橫木
  def('st_station', [
    '...................n',
    '...................nrRr',
    '...................brrRr',
    '...................brrr',
    '...................bdd',
    '...................b',
    '...1111111111......b',
    '..1SSSSSSSSSS1.....b',
    '.1sSsSsSsSsSss1....b',
    '1sssssssssssszz1...b',
    'u1zzzzzzzzzzzz1u...b',
    '.bnnnnnnnnnnnnb....b',
    '.wWwwwwwwwwwww3....b',
    '.wWNNwwbbwwNNw3..tBBBBBt',
    '.wWNNwwbnwwNNw3...nb..n',
    '.wWwwwwbnwwwww3...nb..n',
    '.333333bn333333...nb..n',
    'aqqaqqqaqqqaqqqaqqqnqqa',
    '..a...q.....a.....a..q',
  ]);
  // 軍營：兩頂帳、中間朱旗、前排木柵留一個門
  def('st_camp', [
    '...........nrRr',
    '...........brrRr',
    '...........bdd',
    '...........b',
    '....1......b......1',
    '...1t1.....b.....1t1',
    '..1tBt1....b....1tBt1',
    '.1tBBbt1...b...1tBBbt1',
    '1tBBnbbt1..b..1tBBnbbt1',
    '1tBBnnbbt1.b.1tBBnnbbt1',
    '1ttBnnbtt1.b.1ttBnnbtt1',
    '1111nn1111.b.1111nn1111',
    'B.B.B.B.B.....B.B.B.B.B',
    'bnbnbnbnb.....bnbnbnbnb',
    'bnbnbnbnb.....bnbnbnbnb',
    'nnnnnnnnn.....nnnnnnnnn',
    'aqqaqqqaqqtttqqaqqqaqqa',
  ]);
  // 關：城樓（朱柱、窗）、垛口城牆、門洞
  def('st_gate', [
    '........11111111',
    '.......1SSSSSSSS1',
    '......1sSsSsSsSzz1',
    '.....u1zzzzzzzzzz1u',
    '......rbbbbbbbbbbr',
    '......rbNNbbbbNNbr',
    '......nnnnnnnnnnnn',
    '4.4.4.4.4.4.4.4.4.4.4.4.',
    '544444444444444444444443',
    '543444445444444434444433',
    '544444344411114444434433',
    '544444444100001444444433',
    '543444444100001444434433',
    '544444344100001443444433',
    '544444444100001444444433',
    '333333333100001333333333',
    '.aqqaqqqaqttttqaqqaqqqa',
  ]);
  // 藥林：三棵樹（左葉綠、中右玉綠）、樹下一個藥簍
  def('st_grove', [
    '..........1jj1',
    '.........1gGgj1',
    '........1gGGggj1',
    '..1jj1.1gGgGggjj1',
    '.1lLlj11ggGggggj1..1jj1',
    '1lLLlj1.1gggggjj1.1gGgj1',
    '1lLllk1..1jjjj1..1gGggj1',
    '.1lkk1.....nb....1ggggj1',
    '..nb.......nb.....1gjj1',
    '..nb.......nb......nb',
    '..nb.....1tBBBt1...nb',
    '.lLl.....1BlLGB1..Ll',
    'kl.k......1BBB1..k.lk',
    '.aqqaqqqaqqqaqqqaqqqaqa',
  ]);
  // 礦：赭石禿坡、坑木框的礦口、軌道與一輛礦車
  def('st_mine', [
    '..............111',
    '............11CCc1',
    '..........11CCcccc1',
    '........11CCccccccee1',
    '......11CCcccccccceee1',
    '....11CCbbbbbbbbbbceee1.',
    '...1CCcccBn0000nBcceeee1',
    '..1CccccbBn0000nBbcceee1',
    '.1CceccccBn0000nBccceee1',
    '1CcccccccBn0000nBcccee1',
    '1ccecccccBn0000nBccceee1',
    '1eeeeeeeebn3nn3nbeeeee1',
    '..q.c.....cRCRc.....a',
    '.........1222221',
    '..a......1343431..q',
    '........3n21nn12n3',
    '.aqqaqqqaqqqaqqqaqqqaqa',
  ]);
  // 沼：歪斜的枯樹、蘆葦、墨綠的死水、浮著一個頭骨
  def('st_marsh', [
    '..n....n',
    '...n..n',
    '....nn....n',
    '.n..bn...n',
    '..n.bn..n',
    '...nbbnn',
    '....bn.........o.y',
    '....bn........oy.yo',
    '....bn.......kyk.ky',
    '...nbbn......kk.kkk',
    '..qqqqqzzzzzzzzzkkzzqq',
    '.quzzzsSszzzzSszzzzzzuq',
    'qzuzzzzzzwWwzzzzzszzzzuq',
    'qzzuzzzzzw0wzzzSszzzzuzq',
    '.qzzuuzzzzzzzzzzzzuuzzq',
    '..qqqqqqqqqqqqqqqqqqqq',
  ], { 'z': '#3a4a40', 'u': '#28332c', 's': '#5a6e60', 'S': '#8a9c88' });
  // 古窯：饅頭形的磚窯、黑窯口裡一點餘燼、旁邊兩塊墓碑
  def('st_kiln', [
    '.........1111',
    '.......11CCcc11',
    '......1CCcccccce1',
    '.....1Ccccccccee1',
    '....1Ccceccccccee1',
    '....1Cccccccccece1',
    '...1Cccc111111ccee1',
    '...1Ccc1000d001cee1..1',
    '...1Ccc10dEd001cee1.141',
    '.1.1Ccc100d0001cee1.131',
    '1411eee10000001eee1a131a',
    'q3q1111110000111111qqqqq',
    '.aqqaqqqaqqqaqqqaqqqaqa',
  ]);
  // 祭窟：灰岩裡一個深窟、洞口懸著朱布、深處兩點紅光、洞底一盆火
  def('st_cave', [
    '......11111',
    '....11344431111',
    '...1344443444331',
    '..13444434444433311',
    '.1344441rRrR14443331',
    '.134441000000144433331',
    '13444100000000144433331',
    '134410000000000144333331',
    '134410000r00r00144333331',
    '134410000000000144333331',
    '1333100fFf00000133333321',
    '122211111111111122222221',
    '.aqqaqqqaqqqaqqqaqqqaqa',
  ]);
  // 古塚：長草的大土丘、丘前一塊石碑
  def('st_mound', [
    '........111111',
    '......11LLllll11',
    '.....1LLll11llkk1',
    '....1LLll1W51llkk1',
    '...1Lllll1W41lllkk1',
    '..1Llllll1541llllllkk1',
    '.1Lllllll1W41lllllllkk1',
    '1Llllllll1541llllllllkk1',
    '1llllllll1441llllllllkk1',
    '1klllllll1331lllllllkkk1',
    '1kkkllla3333aqlkkkkkkkk1',
    '.aqqaqqqaqqqaqqqaqqqaqa',
  ]);
  // 獸徑：長角的獸頭骨、一截肋骨、枯草
  def('st_bones', [
    '...W..............W',
    '..Ww..............wW',
    '..w4w............w4w',
    '...w4w..........w4w',
    '....w41wWWWWWWw14w',
    '......1WWWWWWww1',
    '......1W00ww00w1',
    '......1WW0ww0ww1',
    '.......1wwWwww1',
    '.......1w1ww1w1......w',
    '..o.....1w00w1..w.w.wWw',
    '.yo.y....1111..wWwWwWw4',
    'o.y..o..........w4w4w4',
    '.aqqaqqqaqqqaqqqaqqqaqa',
  ]);
  // 營地：灰麻布帳、帳前一堆篝火、一堆撿來的骨頭
  def('st_bonecamp', [
    '......1',
    '.....1A1',
    '....1AAa1',
    '...1AAAaa1',
    '..1AAAqaaa1......F',
    '.1AAAqqqaaa1....fFf...w',
    '1AAAAqqqaaaa1..fFFf.wWw',
    '1aaaaqqqaaaa1.nfFFfnWwW4',
    '1111111111111..bnnb.w4w4',
    '.aqqaqqqaqqqaqqqaqqqaqa',
  ]);
  // 裂口：地上一道焦墨的裂縫、縫裡透朱光、冒紅霧
  def('st_rift', [
    '..........R',
    '.....R....r.....R',
    '...a..1..1r1..1r..a',
    '.q..11r111d111rR1',
    '...1rE00ddEE0d11..q',
    'a.1rd0000000000Er1',
    '..1Ed00000000dEr1..a',
    '...11rEdd00dEE11',
    '.q...111rr1111...q',
    '..aqqaqqqaqqqaqqqaqqa',
  ]);
  // 鴉巢：枯樹上一個大鳥巢、兩隻烏鴉
  def('st_crow', [
    '............11...11',
    '..n..........11.11',
    '...n...........121',
    '....n...n.......1',
    '.n...n.n',
    '..n..nnn...n...1.1',
    '..nnbBtbBnnn....1',
    '..nbBtBtBtbn',
    '...nbbbbbbn',
    '......bn',
    '......bn',
    '.....nbbn',
    '.aqqqnbbnqqqa',
  ]);
  // 岔口：木頭路標，三塊指向不同方向的牌子，腳下路分岔
  def('st_cross', [
    '.........11',
    '.........Bb',
    '...111111Bb',
    '..1tttttBBb',
    '.1ttbtbttBb',
    '..1tttttBBb',
    '...111111Bb11111',
    '.........Bbtttttt1',
    '.........Bbtbtbttt1',
    '.........Bbtttttt1',
    '.........Bb111111',
    '....11111Bb',
    '...1tbtttBb',
    '....11111Bb',
    '........3Bb3',
    'tt.....344443....tt',
    '..ttt.aqqqqqqa.tt',
    '.....ttt....ttt',
  ]);
  // ---------------- 關卡（路上的稅卡、路障）與暗路點 ----------------
  def('st_toll', [
    '..1',
    '..1rR',
    '..1rrR',
    '..1d',
    '..b',
    '.111',
    '.1B1RRWWRRWWRRW1',
    '.1b1ddwwddwwddw1',
    '.1b1...........1',
    '.1b1...........b',
    '.1b1...........b',
    'q333q........q3q',
    '.aqqaqqqaqqqaqqa',
  ]);
  def('st_dark', [
    '....1111',
    '...1n..1',
    '...n...11',
    '...n..1qq1',
    '...n..1dE1',
    '...n..1mm1',
    '...n...11',
    '...n',
    '..nn',
    '..n',
    '.3n3',
    'aqqqa',
  ]);

  // ---------------- 趕路小人：16×24，四向（下、左、上；右＝左翻面）× 3 幀（站、跨左、跨右），斗笠、石板藍短褐、背上包袱 ----------------
  var HEAD = [
    '................',
    '................',
    '................',
    '................',
    '.......11.......',
    '......1tB1......',
    '.....1tBBb1.....',
    '...11tBBBBb11...',
    '..1ttBBBBBbbn1..',
    '..111111111111..',
  ];
  var DOWN = HEAD.concat([
    '....1xhhhhx1....',
    '....1h0hh0x1....',
    '.....1hhhx1.....',
    '...1zsszzssz1...',
    '..1zsSszzsszz1..',
    '..1hzsszbzszh1..',
    '..1hzssbbbszh1..',
    '...1zsszzssz1...',
    '...1zszzzzsz1...',
    '...1zzzzzzzz1...',
  ]);
  var UP = HEAD.concat([
    '....1nnnnnn1....',
    '....1nnnnnn1....',
    '...11tBBBBt11...',
    '...1ztBBBBtz1...',
    '..1zsBBbbBBzz1..',
    '..1hzBbbbbBzh1..',
    '..1hztBBBBtzh1..',
    '...1zsszzssz1...',
    '...1zszzzzsz1...',
    '...1zzzzzzzz1...',
  ]);
  var SIDE = HEAD.concat([
    '....1hhhxn1.....',
    '...1h0hxnn1.....',
    '....1hxnn1......',
    '....1zsszt1.....',
    '...1zsSszBt1....',
    '...1hzsszBb1....',
    '....1zssznn1....',
    '....1zszzz1.....',
    '....1zzzzz1.....',
    '....1zzzzz1.....',
  ]);
  var LEGS = {   // 正面／背面三幀、側面三幀（最後 4 列）
    front: [['....1zz11zz1....', '....1zz11zz1....', '....1nn11nn1....', '....111..111....'],
      ['....1zz11zz1....', '....1zz1.1nn1...', '....1nn1..111...', '....111.........'],
      ['....1zz11zz1....', '...1nn1.1zz1....', '...111..1nn1....', '.........111....']],
    side: [['.....1zz1z1.....', '.....1zz1z1.....', '.....1nn1n1.....', '....1nnn11......'],
      ['....1zz1.1z1....', '...1zz1...1u1...', '..1nn1....1nn1..', '..111......111..'],
      ['....1uz1.1z1....', '...1uu1...1z1...', '..1nn1....1nn1..', '..111......111..']],
  };
  // 提燈（夜裡）：照方向畫在手邊的那幾格（[列, 欄, 字串]）
  var LAMP = {
    0: [[15, 13, 'n'], [16, 12, '1d1'], [17, 12, 'fFf'], [18, 12, 'FYF'], [19, 12, 'fFf'], [20, 12, '1d1']],
    1: [[15, 1, 'n'], [16, 0, '1d1'], [17, 0, 'fFf'], [18, 0, 'FYF'], [19, 0, 'fFf'], [20, 0, '1d1']],
    3: [[15, 1, 'n'], [16, 0, '1d1'], [17, 0, 'fFf'], [18, 0, 'FYF'], [19, 0, 'fFf'], [20, 0, '1d1']],
  };
  function figRows(dir, k, lamp) {
    var d = dir === 2 ? 1 : dir, body = d === 0 ? DOWN : d === 3 ? UP : SIDE, legs = LEGS[d === 1 ? 'side' : 'front'][k];
    var rows = body.concat(legs).map(function (r) { return r.split(''); });
    if (lamp && LAMP[d]) LAMP[d].forEach(function (q) { for (var i = 0; i < q[2].length; i++) rows[q[0]][q[1] + i] = q[2].charAt(i); });
    if (dir === 2) rows = rows.map(function (r) { return r.slice().reverse(); });   // 右＝左翻面
    return rows.map(function (r) { return r.join(''); });
  }

  // ---------------- 轉成畫布（快取） ----------------
  var CACHE = {};
  function paint(rows, w, h, pal) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d');
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var ch = rows[y].charAt(x); if (!ch || ch === '.') continue;
      var col = pal[ch] || PAL[ch]; if (!col) continue;
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
    return c;
  }
  function canvas(id, opt) {
    var A = ART[id]; if (!A) return null;
    var night = !!(opt && opt.night), key = id + (night ? ':n' : '');
    if (CACHE[key]) return CACHE[key];
    var pal = {}; if (A.pal) Object.keys(A.pal).forEach(function (k) { pal[k] = A.pal[k]; }); if (night) Object.keys(NIGHT).forEach(function (k) { pal[k] = NIGHT[k]; });
    return (CACHE[key] = paint(A.rows, A.w, A.h, pal));
  }
  // DEV-ART2-d：街上路人共用同一副走路幀，只換衣帽的顏色（v＝man、woman、elder、child、soldier；不給＝主角）
  var VAR = {
    man: { z: '#4b4640', s: '#736d64', S: '#9c958a', t: '#9c958a', B: '#736d64', b: '#4b4640' },
    woman: { z: '#6e2018', s: '#b5382c', S: '#dc6350', t: '#2b2723', B: '#40291a', b: '#2b2723' },
    elder: { z: '#736d64', s: '#c6bfb1', S: '#d8cfbd', t: '#c6bfb1', B: '#9c958a', b: '#736d64' },
    child: { z: '#2f5a45', s: '#5f9a7a', S: '#93c9a8', t: '#2b2723', B: '#40291a', b: '#2b2723' },
    soldier: { z: '#6e2018', s: '#2b2723', S: '#4b4640', t: '#b5382c', B: '#6e2018', b: '#40291a' },
  };
  function fig(dir, k, lamp, v) {
    var key = 'fig:' + dir + ':' + k + ':' + (lamp ? 1 : 0) + (v ? ':' + v : '');
    if (!CACHE[key]) CACHE[key] = paint(figRows(dir, k, lamp), 16, 24, VAR[v] || {});
    return CACHE[key];
  }
  var URLS = {};
  function figUrl(dir, k, lamp, v) { var key = dir + ':' + k + ':' + (lamp ? 1 : 0) + (v ? ':' + v : ''); if (!URLS[key]) { try { URLS[key] = fig(dir, k, lamp, v).toDataURL('image/png'); } catch (e) { URLS[key] = ''; } } return URLS[key]; }

  // ---------------- 哪個點用哪一張 ----------------
  // 灰窯原 15 區各一張；第二區先用同類型的（SPEC-ART2 10.1：第二區的區立牌之後另畫）
  var BY_NODE = {
    huiyao: 'st_town', yizhan: 'st_station', poxiao: 'st_camp', duyin: 'st_gate', qingwu: 'st_grove', chishi: 'st_mine', fuzhao: 'st_marsh',
    guyao: 'st_kiln', jiku: 'st_cave', guzhong: 'st_mound', kugu: 'st_bones', shigu: 'st_bonecamp', liekou: 'st_rift', yachao: 'st_crow', chakou: 'st_cross',
    zhenxi: 'st_gate', zhangze: 'st_marsh', zz16: 'st_town', zz17: 'st_town', zz18: 'st_town', zz22: 'st_marsh', zz24: 'st_mound',
  };
  function artFor(id) {
    if (BY_NODE[id]) return BY_NODE[id];
    var S = window.SHL_SITES, k = S && S.areaKind ? S.areaKind(id) : null;
    if (k === 'gate') return 'st_toll';
    if (k === 'dark') return 'st_dark';
    var N = window.SHL_DATA && window.SHL_DATA.NODES[id];
    return N && N.kind === 'town' ? 'st_town' : 'st_cross';
  }

  window.SHL_STAND = {
    canvas: canvas, fig: fig, figUrl: figUrl, artFor: artFor,
    size: function (id) { var A = ART[id]; return A ? [A.w, A.h] : null; },
    list: function () { return Object.keys(ART); },
    raw: function (id) { var A = ART[id]; return A ? { rows: A.rows.slice(), w: A.w, h: A.h, palette: Object.assign({}, PAL, A.pal || {}) } : null; },
    figRows: figRows,
    TOWN: { st_town: 1, st_station: 1, st_camp: 1, st_gate: 1, st_bonecamp: 1 },   // 遠看（倍率 6 以下）只留這幾種（城鎮、驛站、營）
    LIT: { st_town: [[3, 13], [11, 13], [19, 16]], st_station: [[3, 13], [11, 13]], st_gate: [[9, 5], [15, 5]], st_camp: [[11, 2]] },   // 夜裡亮的地方（原生格，給光暈用）
  };

  // ---------------- DEV-ART3-g 主角做事的姿勢（立體場景的採集、生火演出用）：16×24，側面朝左（flip＝朝右） ----------------
  // swing 鎬舉過頭、strike 鎬砸下去、crouch 蹲下（採藥、看獸跡、撿柴、生火、翻找）。鎬：柄 n、頭 3／4、輪廓 1
  var POSE = {
    swing: { base: 'side', add: [[11, 12, '1hh1'], [12, 12, '1h1'], [10, 14, 'n'], [9, 14, 'n'], [8, 14, 'n'], [7, 14, 'n'], [6, 14, 'n'], [5, 14, 'n'], [4, 14, 'n'], [3, 14, 'n'], [2, 6, '144433n1'], [1, 6, '11111'], [3, 5, '1']] },
    strike: { base: 'side', add: [[15, 3, 'hh'], [16, 2, 'n'], [17, 2, 'n'], [18, 1, 'n'], [19, 1, 'n'], [20, 0, 'n'], [21, 0, '1443'], [22, 0, '11'], [20, 1, '3']] },
    crouch: { base: 'crouch', add: [[20, 2, 'hh'], [21, 2, 'h']] },
  };
  function poseRows(name) {
    var P = POSE[name] || POSE.crouch, rows;
    if (P.base === 'crouch') rows = ['................', '................', '................', '................', '................', '................', '................']
      .concat(HEAD.slice(4), SIDE.slice(HEAD.length, HEAD.length + 8), ['....1zzzzzz1....', '...1nnzz11nn1...', '...111....111...']);
    else rows = figRows(1, 0, false);
    rows = rows.map(function (r) { return r.split(''); });
    P.add.forEach(function (q) { for (var i = 0; i < q[2].length; i++) if (rows[q[0]] && q[1] + i < 16) rows[q[0]][q[1] + i] = q[2].charAt(i); });
    return rows.map(function (r) { return r.join(''); });
  }
  function pose(name, flip) {
    var key = 'pose:' + name + ':' + (flip ? 1 : 0);
    if (!CACHE[key]) { var rows = poseRows(name); if (flip) rows = rows.map(function (r) { return r.split('').reverse().join(''); }); CACHE[key] = paint(rows, 16, 24, {}); }
    return CACHE[key];
  }
  window.SHL_STAND.pose = pose;

  // ---------------- DEV-ART3-i 背景人的姿勢與換色（立體場景的背景人用；一律成年人的身形，不畫孩童） ----------------
  // person(姿勢, 換色, 幀, 翻面, 頭) → 畫布。頭（帽、髻、巾、方帽）與身子分開蓋：頭是 12×9 的章（上 6 列帽髮＋下 3 列臉），身子照姿勢一列列寫。
  // 佔位字：z s S 衣（暗中亮）、J 頭髮、K M 頭巾或方帽（暗、中）、t B b 斗笠、e c 搬的箱子；換色只換這幾個字。側面一律朝左（翻面＝朝右）。
  var TOP = {
    hat: ['.....11.....', '....1tB1....', '...1tBBb1...', '.11tBBBBb11.', '1ttBBBBBbbn1', '111111111111'],
    bun: ['............', '............', '.....11.....', '....1JJ1....', '...1JJJJ1...', '..1JJJJJJ1..'],
    wrap: ['............', '............', '............', '...111111...', '..1KKMMKK1..', '..1KKKKKK1..'],
    cap: ['............', '............', '...111111...', '...1KMMK1...', '..11111111..', '..1JJJJJJ1..'],
  };
  var FACE = {
    front: ['..1xhhhhx1..', '..1h0hh0x1..', '...1hhhx1...'],
    side: ['..1hhhxJ1...', '.1h0hxJJ1...', '..1hxJJ1....'],
    back: ['..1JJJJJJ1..', '..1JJJJJJ1..', '...1JJJJ1...'],
  };
  var BODY = {
    front: ['...1zsszzssz1...', '..1zsSszzsszz1..', '..1hzsszbzszh1..', '..1hzssbbbszh1..', '...1zsszzssz1...', '...1zszzzzsz1...', '...1zzzzzzzz1...'],
    side: ['....1zsszz1.....', '...1zsSszz1.....', '...1hzsszz1.....', '....1zsszz1.....', '....1zsszz1.....', '....1zszzz1.....', '....1zzzzz1.....'],
    back: ['...1zzzzzzzz1...', '..1zsSzzzzszz1..', '..1hzszzzzszh1..', '..1hzzzzzzzzh1..', '...1zzzzzzzz1...', '...1zszzzzsz1...', '...1zzzzzzzz1...'],
  };
  var LEGF = ['....1zz11zz1....', '....1zz11zz1....', '....1nn11nn1....', '....111..111....'], LEGS2 = ['.....1zz1z1.....', '.....1zz1z1.....', '.....1nn1n1.....', '....1nnn11......'];
  var LEGUP = ['....1zz11zz1....', '....1zz1.1nn1...', '....1nn1..111...', '....111.........'];
  // 姿勢：view＝臉朝哪、w×h＝畫布、hd＝頭的章蓋在哪（列、欄）、rows＝[起列, 字串…]、add＝每一幀另外蓋的（[[列, 欄, 字串]…]，'.'＝擦掉）
  var PZ = {
    stand: { view: 'front', hd: [4, 2], rows: [13].concat(BODY.front, LEGF) },
    side: { view: 'side', hd: [4, 2], rows: [13].concat(BODY.side, LEGS2) },
    back: { view: 'back', hd: [4, 2], rows: [13].concat(BODY.back, LEGF) },
    armsfold: { view: 'front', hd: [4, 2], rows: [13, '...1zsszzssz1...', '..1zsSszzsszz1..', '..1zxhhhhhhxz1..', '..1zzzzzzzzzz1..', '...1zsszzssz1...', '...1zszzzzsz1...', '...1zzzzzzzz1...'].concat(LEGF) },
    // 招手（朝鏡頭右邊舉手；兩幀＝手擺）
    wave: { view: 'front', hd: [4, 2], rows: [13, '...1zsszzssz1z1.', '..1zsSszzsszzz1.', '..1hzsszbzssz1..', '..1hzssbbbsz1...', '...1zsszzssz1...', '...1zszzzzsz1...', '...1zzzzzzzz1...'].concat(LEGF),
      add: [[[7, 12, '1hh1'], [8, 12, '1hh1'], [9, 13, '1z1'], [10, 13, '1z1'], [11, 13, '1z1'], [12, 12, '1zz1']], [[7, 13, '1hh1'], [8, 13, '1hh1'], [9, 13, '1z1'], [10, 13, '1z1'], [11, 13, '1z1'], [12, 12, '1zz1']]] },
    // 指著人（側面、手平伸向前）
    point: { view: 'side', hd: [4, 2], rows: [13, '....1zsszz1.....', '1hhhzsSszz1.....', '.111zsszzz1.....', '....1zsszz1.....', '....1zsszz1.....', '....1zszzz1.....', '....1zzzzz1.....'].concat(LEGS2),
      add: [[], [[14, 0, '.1hh'], [13, 0, '1h..']]] },
    // 掀（側面、手往前上舉：掀油布、掀蒸籠、撩簾子）
    lift: { view: 'side', hd: [4, 2], rows: [11, '.1hh1', '..1z1', '...1zzsszz1.....', '...1zsSszz1.....', '....1zsszz1.....', '....1zsszz1.....', '....1zsszz1.....', '....1zszzz1.....', '....1zzzzz1.....'].concat(LEGS2) },
    // 蹲（側面；兩幀＝擲骰：手落地、手揚起）
    squat: { view: 'side', hd: [7, 2], rows: [16, '....1zsszz1.....', '...1zsSssz1.....', '...1zzsszz1.....', '...1zsszz11.....', '...1zzzzzz1.....', '..1zzzzzzz1.....', '..1nnz11nn1.....', '..111...111.....'],
      add: [[[20, 0, '1hh1'], [21, 0, '1hh']], [[16, 1, '1hh1'], [17, 2, '1z']]] },
    // 坐凳（側面、腿朝前；凳子另外擺）
    sit: { view: 'side', hd: [6, 2], rows: [15, '....1zsszz1.....', '...1zsSszz1.....', '...1hzsszz1.....', '....1zsszz1.....', '.11111zzzz1.....', '1zzzzzzzzz1.....', '1nz1............', '1nz1............', '1nn11...........'],
      add: [[], [[17, 2, '1hh'], [16, 2, '1h']]] },
    // 坐門檻、坐地（正面、膝蓋拱起；第二幀＝手到嘴邊：剔牙、喝）
    sitlow: { view: 'front', hd: [8, 2], rows: [17, '...1zsszzssz1...', '..1zsSszzsszz1..', '..1hzzsszzszh1..', '..1zzzzzzzzzz1..', '..1zz1zzzz1zz1..', '..1nn1....1nn1..', '..1111....1111..'],
      add: [[], [[17, 9, '1h1'], [16, 9, 'hh'], [19, 11, 'z']]] },
    // 躺（24×12，頭朝左；第二幀＝翻身、手甩上來）
    lie: { view: 'none', w: 24, h: 12, rows: [4, '..111.........1111......', '.1JJh1.1111111zzzz1.....', '1JJhh11zsSsszzzzzz111...', '1Jhhhh1zssssszzzzzznn1..', '.1hhh11zzzzzzzzzzzznn1..', '..111.11111111111111111.'],
      add: [[], [[3, 9, '1hh1'], [4, 9, '1zz1'], [5, 9, '1zz1']]] },
    // 搬箱（正面、箱子抱在身前）
    carry: { view: 'front', hd: [4, 2], rows: [13].concat(BODY.front, LEGF), add: [[[14, 2, '1heeeeeeeeh1'], [15, 2, '1ecceccecce1'], [16, 2, '1eeeeeeeeee1'], [17, 3, '1111111111']]] },
    // 掃地（側面、掃帚斜在身前）
    sweep: { view: 'side', hd: [4, 2], rows: [13].concat(BODY.side, LEGS2), add: [[[15, 2, 'hh'], [16, 2, 'o'], [17, 2, 'o'], [18, 1, 'o'], [19, 1, 'o'], [20, 1, 'o'], [21, 0, '1yy1'], [22, 0, 'yYyy'], [23, 0, '1111']], [[15, 3, 'hh'], [16, 3, 'o'], [17, 3, 'o'], [18, 2, 'o'], [19, 2, 'o'], [20, 2, 'o'], [21, 1, '1yy1'], [22, 1, 'yYyy'], [23, 1, '1111']]] },
    // 舉竿（側面、兩手舉著頂上帶火的竿子：架梯點燈）
    reach: { view: 'side', hd: [4, 2], rows: [13].concat(BODY.side, LEGS2), add: [[[0, 1, 'fF'], [1, 2, 'n'], [2, 2, 'n'], [3, 2, 'n'], [4, 2, 'n'], [5, 2, 'n'], [6, 1, '1n1'], [7, 1, '1h1'], [8, 1, '1h1'], [9, 1, '1z1'], [10, 1, '1z1'], [11, 1, '1z'], [12, 2, 'z'], [15, 3, 'z']]] },
    // 被架著（正面、兩手被往兩邊拉、一腳離地；架人那一組用）
    held: { view: 'front', hd: [3, 2], rows: [12, '..11zsszzssz11..', '.1hzsSszzsszzh1.', '..11zsszbzsz11..', '...1zssbbbsz1...', '...1zsszzssz1...', '...1zszzzzsz1...', '...1zzzzzzzz1...'].concat(LEGUP) },
  };
  // 換色：衣、髮、頭巾；hd＝預設的頭
  var PV = {
    thug: { z: '#1a1814', s: '#2b2723', S: '#4b4640', K: '#0d0c0a', M: '#2b2723', J: '#1a1612', hd: 'wrap' },
    hatman: { z: '#40291a', s: '#75502f', S: '#a57a4a', t: '#4b4640', B: '#2b2723', b: '#1a1612', J: '#1a1612', hd: 'hat' },
    clerk: { z: '#1d3a2c', s: '#2f5a45', S: '#5f9a7a', J: '#1a1612', hd: 'bun' },
    teller: { z: '#3b2a4a', s: '#6d4c80', S: '#a384bc', K: '#0d0c0a', M: '#2b2723', J: '#9c958a', hd: 'cap' },
    crone: { z: '#2b2723', s: '#4b4640', S: '#736d64', J: '#c6bfb1', hd: 'bun' },
    gambler: { z: '#4b4640', s: '#736d64', S: '#9c958a', J: '#2b2723', hd: 'bun' },
    cook: { z: '#9c958a', s: '#c6bfb1', S: '#f3ecdb', K: '#c6bfb1', M: '#f3ecdb', J: '#1a1612', hd: 'wrap' },
    steward: { z: '#4a1610', s: '#6e2018', S: '#b5382c', J: '#1a1612', hd: 'bun' },
    drunk: { z: '#40291a', s: '#75502f', S: '#9c958a', J: '#2b2723', hd: 'bun' },
    man: { z: '#4b4640', s: '#736d64', S: '#9c958a', t: '#9c958a', B: '#736d64', b: '#4b4640', J: '#2b2723', hd: 'hat' },
    woman: { z: '#6e2018', s: '#b5382c', S: '#dc6350', J: '#1a1612', hd: 'bun' },
    elder: { z: '#736d64', s: '#c6bfb1', S: '#d8cfbd', t: '#c6bfb1', B: '#9c958a', b: '#736d64', J: '#9c958a', hd: 'hat' },
    soldier: { z: '#6e2018', s: '#2b2723', S: '#4b4640', t: '#b5382c', B: '#6e2018', b: '#40291a', J: '#1a1612', hd: 'hat' },
  };
  var PDEF = { J: '#40291a', K: '#2b2723', M: '#4b4640', e: '#6b3a1f', c: '#b26a3a' };
  function stamp(g, r, c, s, see) { for (var i = 0; i < s.length; i++) { var y = r, x = c + i, ch = s.charAt(i); if (see && ch === '.') continue; if (g[y] && x >= 0 && x < g[y].length) g[y][x] = ch; } }   // see：'.' 透過去（身子不擦掉頭）
  function personRows(name, frame, head) {
    var P = PZ[name] || PZ.stand, w = P.w || 16, h = P.h || 24, g = [], i;
    for (i = 0; i < h; i++) g.push(new Array(w + 1).join('.').split(''));
    if (P.view !== 'none') { var top = TOP[head] || TOP.bun, face = FACE[P.view]; top.concat(face).forEach(function (s, k) { stamp(g, P.hd[0] + k, P.hd[1], s); }); }
    for (i = 1; i < P.rows.length; i++) stamp(g, P.rows[0] + i - 1, 0, P.rows[i], true);
    var A = P.add && P.add[Math.min(frame || 0, P.add.length - 1)]; if (A) A.forEach(function (q) { stamp(g, q[0], q[1], q[2]); });
    return g.map(function (r) { return r.join(''); });
  }
  function person(name, v, frame, flip, head) {
    var V = PV[v] || PV.man, hd = head || V.hd, key = 'person:' + name + ':' + (v || '') + ':' + (frame || 0) + ':' + (flip ? 1 : 0) + ':' + hd;
    if (!CACHE[key]) {
      var rows = personRows(name, frame, hd), P = PZ[name] || PZ.stand, pal = {};
      if (flip) rows = rows.map(function (r) { return r.split('').reverse().join(''); });
      Object.keys(PDEF).forEach(function (k) { pal[k] = PDEF[k]; }); Object.keys(V).forEach(function (k) { if (k !== 'hd') pal[k] = V[k]; });
      CACHE[key] = paint(rows, P.w || 16, P.h || 24, pal);
    }
    return CACHE[key];
  }
  // 架人：兩個打手（側面、手伸向中間）一左一右架著中間的人往外推；32×24 一張
  function drag(v, mid, frame) {
    var key = 'drag:' + v + ':' + mid + ':' + (frame || 0); if (CACHE[key]) return CACHE[key];
    var c = document.createElement('canvas'); c.width = 32; c.height = 24; var g = c.getContext('2d');
    g.drawImage(person('point', v, 0, true), 0, 0); g.drawImage(person('point', v, 0, false), 16, 0); g.drawImage(person('held', mid, 0, !!frame), 8, -1 - (frame ? 1 : 0));
    return (CACHE[key] = c);
  }
  // 動物：鹽驢（24×16，側面朝左、背上兩袋鹽）
  var BEAST = {
    donkey: ['..11.1', '..1a11', '.1aa1', '1aAaa1', '1aaaa1111111111', '.1aa1aaaaaaaaaa1', '..1aaa1wWw1wWw1a1', '..1aaa1wWw1wWw1aa1', '...1aa1www1www1aa11', '...1aaa111a111aa1.1', '....1aaaaaaaaaaa1', '....1a1a1....1a1a1', '....1a1a1....1a1a1', '....1a1a1....1a1a1', '....121.21...121.21'],
  };
  function animal(id, flip) {
    var key = 'beast:' + id + ':' + (flip ? 1 : 0); if (CACHE[key]) return CACHE[key];
    var R = BEAST[id] || BEAST.donkey, w = 24, rows = R.map(function (r) { r = (r + new Array(w + 1).join('.')).slice(0, w); return flip ? r.split('').reverse().join('') : r; });
    while (rows.length < 16) rows.unshift(new Array(w + 1).join('.'));
    return (CACHE[key] = paint(rows, w, 16, {}));
  }
  window.SHL_STAND.person = person;
  window.SHL_STAND.drag = drag;
  window.SHL_STAND.animal = animal;
  // 有哪些姿勢（幀數、畫布大小、臉朝哪）、換色、頭（給各包查；測試掃「沒有孩童」也讀這裡）
  window.SHL_STAND.PERSON = {
    poses: Object.keys(PZ).reduce(function (o, k) { var P = PZ[k]; o[k] = { w: P.w || 16, h: P.h || 24, frames: P.add ? P.add.length : 1, view: P.view }; return o; }, {}),
    vars: Object.keys(PV), heads: Object.keys(TOP), beasts: Object.keys(BEAST),
  };
})();
