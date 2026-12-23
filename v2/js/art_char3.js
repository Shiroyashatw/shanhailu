'use strict';
/* V2-5E 試作：寫實比例的人（16×26，小孩 16×18）。預設不用：window.CE_TALL = 1 才換，window.CE_GRADE = 1 整個畫面再套一層低彩度偏冷的調色。
 * ceSprite(look, dir, frame)：look 是現成的欄位；dir 0 正面、1 背面、2 側面（臉朝右）；frame 0 站、1 站著吐氣（上身低一格）、2–5 走路（跨、併、換腳跨、併）。
 * 圖的寫法：每列 15 字，身體的中線在 x 7；只畫裡面的顏色，外框由 ceMerge 照剪影自己描。沒做的頭、身體、手上背上的東西退回 CE_AS 裡最接近的。
 * 字母（中／暗／亮）：h/H/i 髮、s/S/u 膚、e 眼、y/Y/x 帽巾、c/C/d 衣（D 最暗的縫）、p/P/1 褲與裙、w/W/V 飾邊、a/A 腰帶、l/L/4 皮、m/M/2 甲片、f/F/5 毛、b/B 鞋、g 銅、r 紅。
 * shortcut: 躺下、睡覺、騎馬、狀態層照舊畫法；要全遊戲換比例時再補。 */

const CE_W = 16, CE_H = 26, CE_KH = 18;
const CE_FIX = { m: '#767d88', M: '#494d5e', '2': '#a3abb0', l: '#7c5a3c', L: '#523a30', '4': '#a27c52', f: '#b3a68c', F: '#857a68', '5': '#d2c7ab', b: '#4a382c', B: '#332836', g: '#b8954a', r: '#a33a30', t: '#a8905a', T: '#776540', '6': '#cdb679', j: '#c3c9cd', J: '#7d8593', n: '#8a6844', N: '#5c4334', e: '#241c2a' };

/* ---------- 頭：從第 0 列起；f 正面、s 側面。背面由正面換字（臉換成頭髮） ---------- */
const CE_FACE = ['.....seses.....', '.....ussSS.....', '......ssS......', '......SSS......'];
const CE_SFACE = ['....Hhsses.....', '....HSsssss....', '......Ssss.....', '......SS.......'];
const CE_E = '...............';
const CE_HEADS = {
  short: { f: [CE_E, CE_E, '......ihh......', '.....iihhh.....', '.....ihhhH.....', '.....hsssH.....', ...CE_FACE],
    s: [CE_E, CE_E, '.....ihhh......', '....iihhhh.....', '....ihhhhH.....', '....hhhsss.....', ...CE_SFACE] },
  long: { f: [CE_E, CE_E, '......ihh......', '.....iihhh.....', '....iihhhhH....', '....ihsshhH....', '....hsesesH....', '....hussSSH....', '....hhssSHH....', '....hHSSSHH....', '....hH...hH....', '....H.....H....'],
    s: [CE_E, CE_E, '.....ihhh......', '....iihhhh.....', '...iihhhhH.....', '...ihhhsss.....', '...hhhsses.....', '...hhHsssss....', '...hhHssss.....', '...hhHSS.......', '...hHH.........', '....H..........'] },
  bald: { f: [CE_E, CE_E, '......uss......', '.....uusss.....', '.....ussss.....', '.....ssssS.....', ...CE_FACE],
    s: [CE_E, CE_E, '.....usss......', '....uussss.....', '....usssss.....', '....ssssss.....', '....Sssses.....', '....SSsssss....', '......Ssss.....', '......SS.......'] },
  beard: { f: [CE_E, CE_E, '......ihh......', '.....iihhh.....', '.....ihhhH.....', '.....hsssH.....', '.....seses.....', '.....hssSH.....', '.....hhShH.....', '......hhH......', '......hhH......', '.......H.......'],
    s: [CE_E, CE_E, '.....ihhh......', '....iihhhh.....', '....ihhhhH.....', '....hhhsss.....', '....Hhsses.....', '....HShssss....', '......hhhhh....', '......SShhH....', '........hH.....', '........H......'] },
  bun: { hat: '#a04a3a', f: ['.....ihhhH.....', '......yyY......', '.....ihhhH.....', '....iihhhhH....', '....ihhhhhH....', '....hhssshH....', '....hsesesH....', '.....ussSS.....', '......ssS......', '......SSS......'],
    s: ['...iihH........', '....yyY........', '....iihhh......', '....iihhhh.....', '....ihhhhH.....', '....hhhhss.....', '....hhsses.....', '.....Hsssss....', '......Ssss.....', '......SS.......'] },
  topknot: { hat: '#c89a4a', f: ['......ihH......', '.......y.......', '......ihh......', '.....iihhh.....', '.....ihhhH.....', '.....hsssH.....', ...CE_FACE],
    s: ['....ihH........', '.....y.........', '.....ihhh......', '....iihhhh.....', '....ihhhhH.....', '....hhhsss.....', ...CE_SFACE] },
  hat: { hat: '#4a4250', f: ['......xyY......', '.....xyyyY.....', '.....xyyyY.....', '....xyyyyyY....', '....YYYYYYY....', '.....HSSSH.....', ...CE_FACE],
    s: ['.....xyY.......', '....xyyyY......', '....xyyyyY.....', '...xyyyyyY.....', '...YYYYYYY.....', '....hHSSSS.....', ...CE_SFACE] },
  douli: { hat: '#a8905a', f: ['.......x.......', '.....xxyYY.....', '...xxyYyyYYY...', '.xxyyyyYyyyYYY.', '.....HHHHH.....', '.....SSSSS.....', ...CE_FACE],
    s: ['.......x.......', '.....xxyYY.....', '...xxyYyyYYY...', '.xxyyyyYyyyYYY.', '....HHHHHH.....', '....hHSSSS.....', ...CE_SFACE] },
  helmet: { f: ['.......r.......', '......2mM......', '.....2mmmM.....', '.....2mmmM.....', '....2MMMMMM....', '....mHSSSHM....', '....mseSesM....', '....MussSSM....', '....M.ssS.M....', '......SSS......'],
    s: ['......rr.......', '.....2mM.......', '....2mmmM......', '....2mmmmM.....', '...2MMMMMMM....', '...2mMSSSS.....', '...mmMsses.....', '...mMMsssss....', '...MM.Ssss.....', '......SS.......'] },
  kerchief: { hat: '#5a5a62', f: [CE_E, CE_E, '......xyy......', '.....xxyyY.....', '....xyyyyyY....', '....YYYYYYY....', '.....seses.....', '.....ussSS.....', '......ssS......', '......SSS......'],
    s: [CE_E, CE_E, '.....xyyy......', '....xxyyyY.....', '...xyyyyyY.....', '...yYYYYYY.....', '...YHhsses.....', '....HSsssss....', '......Ssss.....', '......SS.......'] },
  hood: { cloth: 1, f: [CE_E, '......dcC......', '.....dcccC.....', '....ddcccCC....', '....dcCCCcC....', '....dCSSSCC....', '....cCeSeCC....', '....dCsssCC....', '....ddCSCcC....', '...ddccccCCC...'],
    s: [CE_E, '.....ddcc......', '....ddcccC.....', '...ddccccCC....', '...dccccCCC....', '...dcccCSSS....', '...dccCSSeS....', '...dccCssss....', '...dcccCssC....', '..ddccccCC.....'] },
  twin: { hat: '#a04a3a', f: [CE_E, CE_E, '...ih.ihh.hH...', '...hyihhhhyH...', '....ihhhhhH....', '....hhssshH....', '....hsesesH....', '.....ussSS.....', '......ssS......', '......SSS......'],
    s: [CE_E, CE_E, '...ihhhhh......', '...hhyhhhh.....', '....ihhhhH.....', '....hhhhss.....', '....hhsses.....', '.....Hsssss....', '......Ssss.....', '......SS.......'] },
  band: { hat: '#8a3f36', f: [CE_E, CE_E, '......ihh......', '.....iihhh.....', '.....hhhhH.....', '.....xyyyY.....', ...CE_FACE],
    s: [CE_E, CE_E, '.....ihhh......', '....iihhhh.....', '....hhhhhH.....', '...yyyyyyY.....', '...yhhsses.....', '....HSsssss....', '......Ssss.....', '......SS.......'] }
};

/* ---------- 身體：從第 10 列起；f 正面、s 側面；leg 腿露不露出來（長衣只露腳）；sl 袖子 n 窄、w 寬；背面由正面換字（bk 沒寫就把交領換成衣色） ---------- */
const CE_BODIES = {
  tunic: { leg: 1, sl: 'n', f: ['...ddwSSSwcC...', '....ddwSwcC....', '....dccwccC....', '....dcwcccC....', '....aaaaaAA....', '....dccCccC....', '...dcCccCcCC...'],
    s: ['.....ddcw......', '.....ddcccw....', '....ddccccC....', '.....dcccC.....', '.....aaaaA.....', '....ddcccC.....', '....dccCcCC....'] },
  robe: { sl: 'w', f: ['...ddwSSSwcC...', '....ddwSwcC....', '....dccwccC....', '....dwccccC....', '....aaaaaAA....', '....dwcCccC....', '....dwcCccC....', '...ddwcCccCC...', '...ddwcCccCC...', '...dcwcCcCCC...', '...dcwcCcCcC...', '..ddcwCccCcCC..', '..ddcwCccCcCC..', '..wwwwwwwwWWW..'],
    s: ['.....ddcw......', '.....ddcccw....', '....ddccccC....', '.....dcccC.....', '.....aaaaA.....', '.....dccCC.....', '....ddccCC.....', '....ddcCcCC....', '....dccCcCC....', '....dccCcCC....', '...ddcCccCC....', '...ddcCccCCC...', '...dccCccCCC...', '...wwwwwwWWW...'] },
  dress: { sl: 'w', nar: 1, f: ['....dwSSSwC....', '....ddwSwcC....', '.....dcwcC.....', '.....dwccC.....', '.....aaaaA.....', '.....aaAaA.....', '....1ppaPpP....', '....1pPapPP....', '...11pPapPPP...', '...1ppPapPpP...', '...1pPppPpPP...', '..11pPppPpPPP..', '..1ppPppPppPP..', '..PPPPPPPPPPP..'],
    s: ['.....ddcw......', '.....ddcccw....', '.....ddcccC....', '.....ddccC.....', '.....aaaaA.....', '.....aaaAA.....', '....11ppPP.....', '....1pPppP.....', '....1pPpPPP....', '...11pPpPPP....', '...1ppPppPP....', '...1pPppPpPP...', '..11pPppPpPP...', '..PPPPPPPPPP...'] },
  apron: { leg: 1, sl: 'n', f: ['...ddwSSSwcC...', '....dVcScWC....', '....dVVwwWC....', '....dVwwwWC....', '....aaaaaAA....', '....dVwwwWC....', '...ddVwwWwCC...', '...dcVwwWwCC...', '.....VwWwW.....', '.....WWWWW.....'],
    s: ['.....ddcw......', '.....ddccVw....', '....ddccVwW....', '.....dccVW.....', '.....aaaaA.....', '....ddcVwW.....', '....dccVwWW....', '....dcCVwWW....', '.......VwWW....', '.......WWW.....'] },
  armor: { leg: 1, sl: 'n', pad: 1, f: ['...ddwSSSwcC...', '....2mwSmmM....', '....MmMmMmM....', '....2mmmmmM....', '....444llLL....', '....2mmmmmM....', '...MmMmMmMmM...', '...2mmmmmmmM...', '...MmMmMmMmM...', '....dcCcCCC....'],
    s: ['.....ddcw......', '.....2mmmw.....', '....MmMmMmM....', '.....2mmmM.....', '.....44llL.....', '....2mmmmM.....', '....MmMmMmM....', '....2mmmmmM....', '....MmMmMmM....', '.....dcCCC.....'] },
  leather: { leg: 1, sl: 'n', f: ['...ddwSSSwcC...', '....44wSwlL....', '....4llwllL....', '....4lwlllL....', '....bgbbbBB....', '....4lLllLL....', '...44lLllLLL...', '...ccCccCcCC...'],
    s: ['.....ddcw......', '.....44llw.....', '....44llllL....', '.....4lllL.....', '.....bbbbg.....', '....44llLL.....', '....4lLllLL....', '....ccCcCCC....'] },
  furcoat: { leg: 1, sl: 'f', f: ['...55ffSffFF...', '...d5ffffFcC...', '....dcfFccC....', '....dcfFccC....', '....44lllLL....', '....dcfFccC....', '...ddcfFccCC...', '...dccfFccCC...', '...5ff5ffFFF...'],
    s: ['....55ffFF.....', '....d5fffFF....', '....ddcccfF....', '.....dcccf.....', '.....44llL.....', '....ddcccf.....', '....ddccCfF....', '....dccCcfF....', '....5ff5fFF....'] },
  bare: { leg: 1, sl: 'b', f: ['...uussSssSS...', '....uussssS....', '....ussSssS....', '.....sssSS.....', '....aaaaaAA....', '....1ppPppP....', '....1ppDppP....'],
    s: ['.....uuss......', '.....uusss.....', '....uussssS....', '.....usssS.....', '.....aaaaA.....', '.....1pppP.....', '.....1pppP.....'] }
};
// 小孩：頭照大人的（少最上面一列），身體自己的
const CE_KID = { f: ['.....dwSwC.....', '....ddcwccC....', '....ddwcccC....', '....aaaaaAA....', '....dccCccC....'], s: ['.....ddcw......', '.....ddcccC....', '....ddccccC....', '....aaaaaaA....', '....ddccCCC....'] };

const CE_AS = {
  head: { cap: 'hat', futou: 'hat', turban: 'kerchief', furcap: 'hood', crown: 'topknot', tonsure: 'bald', pony: 'long', braid: 'long', veil: 'long', wild: 'long', straw: 'douli' },
  body: { short: 'tunic', vest: 'leather', rag: 'tunic', gown: 'robe', silk: 'robe', kasaya: 'robe', skirt: 'dress', plate: 'armor', cloak: 'furcoat', suoyi: 'furcoat' },
  hand: { sword: 'saber', axe: 'hammer', club: 'hammer', cane: 'staff', broom: 'staff', flag: 'spear' },
  back: { box: 'basket', bundle: 'basket', spear: 'sword', qin: 'sword', pl_staff: 'sword', pl_axe: 'sword', pl_hammer: 'sword' }
};

/* ---------- 一小張格子：[顏色]，畫完才一次塗到畫布 ---------- */
const ceBuf = () => new Array(CE_W * CE_H).fill(null);
function cePut(b, c, x, y, w, h) { for (let j = y; j < y + (h || 1); j++) for (let i = x; i < x + (w || 1); i++) if (c && i >= 0 && i < CE_W && j >= 0 && j < CE_H) b[j * CE_W + i] = c; }
function ceRows(b, rows, pal, x0, y0) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') cePut(b, pal[r[i]], x0 + i, y0 + j); }); }
// 把 src 疊到 dst：先在四周描一圈 ol（over：只描在 dst 已經有東西的地方），再放本身
function ceMerge(dst, src, ol, over) {
  for (let y = 0; ol && y < CE_H; y++) for (let x = 0; x < CE_W; x++) {
    if (!src[y * CE_W + x]) continue;
    for (const [i, j] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { if (i < 0 || j < 0 || i >= CE_W || j >= CE_H) continue; const k = j * CE_W + i; if (!src[k] && (!over || dst[k])) dst[k] = ol; }
  }
  src.forEach((c, k) => { if (c) dst[k] = c; });
}
// 低彩度：往自己的灰靠 t，再壓暗一點
function ceMute(hex, t, f) { const c = rgb(shade(hex, 1)), l = c[0] * .3 + c[1] * .59 + c[2] * .11; return '#' + c.map((v) => Math.min(255, Math.round((v + (l - v) * t) * f)).toString(16).padStart(2, '0')).join(''); }
function cePal(look, hd, bid) {
  const pal = Object.assign({}, CE_FIX), T = (a, b, c, col, t, f) => { const k = caTone(ceMute(col, t, f)); pal[a] = k[1]; pal[b] = k[0]; pal[c] = k[2]; };
  const sk = caSkin(ceMute(SKIN[look.skin || 0], .22, look.pale ? 1 : .94)); pal.s = sk[1]; pal.S = sk[0]; pal.u = sk[2];
  T('h', 'H', 'i', look.hair || '#3a2a22', .25, .95); T('c', 'C', 'd', look.cloth || '#887a68', .38, 1.04); T('w', 'W', 'V', look.trim || '#cfc4a8', .3, .88);
  T('p', 'P', '1', look.pants || (bid === 'dress' ? shade(look.cloth || '#887a68', .8) : '#4a4458'), .38, 1.2);
  T('y', 'Y', 'x', look.hat || hd.hat || '#7a5a3a', .35, .88); T('a', 'A', 'A0', look.sash || '#8a4a36', .2, .9);
  if (look.body === 'cloak' || look.body === 'suoyi') { const k = look.body === 'suoyi' ? ['#776540', '#a8905a', '#cdb679'] : [pal.W, pal.w, pal.V]; pal.F = k[0]; pal.f = k[1]; pal['5'] = k[2]; if (k[0] === '#776540') T('c', 'C', 'd', '#9a8450', 0, 1); }
  pal.D = shade(pal.C, .76);
  return pal;
}

/* ---------- 手上的：x、y 是握著的那隻手；畫在自己的一層，疊上去時描外框 ---------- */
function ceLine(b, c, x0, y0, x1, y1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) cePut(b, c, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n)); }
const CE_HAND = {
  saber: (b, p, x, y) => { cePut(b, p.j, x, y - 9, 1, 8); cePut(b, p.J, x + 1, y - 10, 1, 9); cePut(b, p.g, x - 1, y - 1, 4); cePut(b, p.N, x, y, 1, 2); cePut(b, p.g, x, y + 2, 2, 1); },
  spear: (b, p, x, y) => { cePut(b, p.n, x, 4, 1, 21); cePut(b, p.N, x, y + 2, 1, 23 - y); cePut(b, p.j, x, 0, 1, 3); cePut(b, p.J, x + 1, 1, 1, 2); cePut(b, p.r, x - 1, 4, 3, 1); cePut(b, p.r, x, 5, 1, 1); },
  bow: (b, p, x, y) => { ceLine(b, p.F, x - 1, y - 7, x - 1, y + 7); cePut(b, p.n, x, y - 7, 1, 2); cePut(b, p['4'], x + 1, y - 5, 1, 10); cePut(b, p.N, x + 1, y, 1, 5); cePut(b, p.n, x, y + 5, 1, 2); },
  hoe: (b, p, x, y) => { cePut(b, p.n, x, 5, 1, 20); cePut(b, p.N, x, y + 2, 1, 23 - y); cePut(b, p.J, x, 4, 3, 1); cePut(b, p.J, x + 1, 5, 2, 2); cePut(b, p.j, x + 1, 7, 2, 1); },
  staff: (b, p, x, y) => { cePut(b, p['4'], x, 5, 1, 9); cePut(b, p.n, x, 14, 1, 11); },
  hammer: (b, p, x, y) => { cePut(b, p.n, x, y - 5, 1, 8); cePut(b, p.J, x - 1, y - 8, 4, 3); cePut(b, p.j, x - 1, y - 8, 3, 1); },
  rod: (b, p, x, y) => { ceLine(b, p['4'], x - 1, y + 4, x + 2, 0); },
  basket: (b, p, x, y) => { cePut(b, p.T, x - 1, y, 1, 3); cePut(b, p.T, x + 1, y, 1, 3); ceWeave(b, p, x - 1, y + 3, 4, 4); },
  lantern: (b, p, x, y) => { cePut(b, p.N, x, y - 1, 2, 1); cePut(b, p.N, x + 1, y, 1, 2); cePut(b, p.r, x, y + 2, 3, 4); cePut(b, '#e8b860', x + 1, y + 3, 1, 2); cePut(b, p.N, x, y + 6, 3, 1); }
};
/* ---------- 背上的：f 正面（在人後面）、b 背面（在人前面）、s 側面（背後那一側）；st 正面、側面胸前有沒有一條帶子 ---------- */
const ceWeave = (b, p, x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) cePut(b, j === 0 ? p['6'] : (i + j) % 2 && j % 2 ? p.T : i > w - 3 ? p.T : p.t, x + i, y + j); };
const CE_BACK = {
  basket: { st: 1, f: (b, p) => ceWeave(b, p, 2, 7, 11, 9), b: (b, p) => ceWeave(b, p, 3, 8, 9, 10), s: (b, p) => ceWeave(b, p, 0, 8, 5, 10) },
  pack: { st: 1, f: (b, p) => cePut(b, p.F, 10, 8, 3, 4), b: (b, p) => { cePut(b, p.f, 3, 11, 9, 5); cePut(b, p.F, 4, 15, 8, 2); cePut(b, p['5'], 4, 11, 4, 1); cePut(b, p.F, 6, 10, 3, 1); cePut(b, p.L, 7, 11, 1, 6); }, s: (b, p) => { cePut(b, p.f, 1, 11, 4, 5); cePut(b, p.F, 2, 15, 3, 2); cePut(b, p['5'], 1, 11, 2, 1); } },
  bow: { st: 1, f: (b, p) => { cePut(b, p.l, 11, 8, 2, 4); cePut(b, p['5'], 11, 5, 1, 3); cePut(b, p.r, 13, 5, 1, 2); cePut(b, p.F, 12, 6, 1, 2); },
    b: (b, p) => { ceLine(b, p.n, 2, 8, 4, 19); cePut(b, p.l, 8, 10, 3, 8); cePut(b, p.L, 10, 10, 1, 8); cePut(b, p['4'], 8, 11, 3, 1); cePut(b, p['5'], 8, 7, 1, 3); cePut(b, p.r, 9, 7, 1, 2); cePut(b, p['5'], 10, 7, 1, 3); },
    s: (b, p) => { cePut(b, p.l, 2, 10, 3, 7); cePut(b, p.L, 2, 15, 3, 2); cePut(b, p['5'], 1, 7, 1, 3); cePut(b, p.r, 2, 7, 1, 2); cePut(b, p['5'], 3, 7, 1, 3); } },
  sword: { st: 1, f: (b, p) => { ceLine(b, p.N, 11, 10, 13, 6); cePut(b, p.g, 11, 9, 3, 1); cePut(b, p.r, 13, 5, 1, 1); }, b: (b, p) => { ceLine(b, p.L, 10, 9, 4, 19); ceLine(b, p.l, 9, 9, 3, 19); cePut(b, p.g, 9, 8, 3, 1); ceLine(b, p.N, 11, 7, 12, 5); }, s: (b, p) => { ceLine(b, p.L, 4, 9, 1, 19); cePut(b, p.g, 3, 8, 3, 1); ceLine(b, p.N, 4, 7, 5, 5); } },
  pole: { all: (b, p) => { cePut(b, p['4'], 0, 10, 15, 1); for (const x of [0, 12]) { cePut(b, p.N, x + 1, 11, 1, 4); ceWeave(b, p, x, 15, 3, 5); } } },
  shield: { f: (b, p) => { cePut(b, p.l, 1, 9, 13, 8); }, b: (b, p) => { cePut(b, p.l, 3, 10, 9, 9); cePut(b, p.l, 4, 9, 7, 11); cePut(b, p['4'], 4, 9, 5, 1); cePut(b, p.L, 10, 12, 2, 7); cePut(b, p.J, 3, 14, 9, 1); cePut(b, p.j, 6, 13, 3, 3); }, s: (b, p) => { cePut(b, p.l, 2, 10, 3, 9); cePut(b, p.J, 2, 11, 1, 7); } }
};

/* ---------- 腿、手臂 ---------- */
// 側身的腿：每一列的 x（兩格寬＋暗邊一格），最後兩列是鞋；走路的四格各一對 [近的那條, 遠的那條]
const CE_SLEG = [
  [[6, 6, 6, 6, 6], [6, 6, 6, 6, 6]],
  [[7, 8, 8, 9, 9], [5, 5, 4, 3, 2]],
  [[6, 6, 6, 6, 6], [7, 7, 6, 4, 3]],
  [[5, 5, 4, 3, 2], [7, 8, 8, 9, 9]],
  [[7, 7, 6, 4, 3], [6, 6, 6, 6, 6]]
];
function ceLegS(b, xs, y0, foot, near, pal, up) {
  const n = foot - 1 - y0, t = near ? ['1', 'p', 'P'] : ['P', 'P', 'D'];
  for (let i = 0; i < n - up; i++) { const x = xs[Math.min(4, Math.floor(i * 5 / n))]; t.forEach((c, k) => cePut(b, pal[c], x + k - 1, y0 + i)); }
  const x = xs[4], y = foot - 1 - up; cePut(b, pal[near ? 'b' : 'B'], x - 1, y, 3, 1); cePut(b, pal[near ? 'b' : 'B'], x - 1, y + 1, up ? 2 : 4, 1); if (near) cePut(b, pal.B, x + 1, y);
}
function ceLegF(b, x, y0, foot, pal, lit) {
  for (let y = y0; y < foot - 1; y++) { cePut(b, pal[lit ? '1' : 'p'], x, y); cePut(b, pal.p, x + 1, y); cePut(b, pal.P, x + 2, y); }
  cePut(b, pal.P, x, foot - 2, 3, 1); cePut(b, pal.b, x, foot - 1, 3, 2); cePut(b, pal.B, x + 2, foot - 1, 1, 2); cePut(b, pal.B, x, foot, 3, 1);
}
// 手臂：袖子每列一個 [x, y]，兩格寬；最後一個是手
const CE_SARM = { hang: [[6, 11], [6, 12], [6, 13], [6, 14], [7, 15], [7, 16]], fwd: [[6, 11], [7, 12], [7, 13], [8, 14], [9, 15], [11, 15]], back: [[6, 11], [5, 12], [4, 13], [4, 14], [3, 15], [2, 16]], hold: [[6, 11], [6, 12], [7, 13], [8, 14], [10, 14], [12, 14]] };
function ceArm(dst, pts, pal, sl, far, soft) {
  const b = ceBuf(), t = sl === 'b' ? ['u', 's', 'S'] : ['d', 'c', 'C'], n = pts.length - 1;
  pts.slice(0, n).forEach(([x, y], i) => {
    const wide = sl === 'w' && i >= n - 3 ? 1 : 0;
    cePut(b, pal[far ? t[2] : t[0]], x - wide, y); cePut(b, pal[far ? t[2] : t[1]], x + 1 - wide, y, 1 + wide, 1); cePut(b, pal[t[2]], x + 1, y);
    if (wide) cePut(b, pal[i === n - 1 ? 'w' : t[far ? 2 : 1]], x - 1, y + 1, 3, 1);
    if (sl === 'f' && i === n - 1) cePut(b, pal.f, x, y, 2, 1);
  });
  const [hx, hy] = pts[n]; cePut(b, pal[far ? 'S' : 's'], hx, hy, 2, 1); cePut(b, pal.S, hx, hy + 1, 2, 1);
  ceMerge(dst, b, soft ? pal[t[2]] : sl === 'b' ? pal.S : pal.D, true);
}
const CE_MIR = (pts) => pts.map(([x, y]) => [13 - x, y]);
const CE_FARM = { hang: [[2, 11], [2, 12], [2, 13], [2, 14], [2, 15], [2, 16]], fwd: [[2, 11], [2, 12], [2, 13], [2, 14], [3, 15]], back: [[2, 11], [2, 12], [1, 13], [1, 14], [1, 15], [1, 16]], hold: [[2, 11], [2, 12], [1, 13], [1, 14], [1, 15]] };

/* ---------- 畫一張 ---------- */
const CE_SPR = new Map();
const ceAs = (k, v, T) => T[v] ? v : T[CE_AS[k][v]] ? CE_AS[k][v] : '';
const ceBackRow = (r, y, hid) => r.replace(/[sSue]/g, (c, x) => y > 7 && hid !== 'long' && hid !== 'helmet' && hid !== 'hood' ? 'S' : y > 8 ? 'S' : hid === 'bald' ? 's' : hid === 'helmet' ? (x > 8 ? 'M' : 'm') : hid === 'hood' ? 'c' : x > 8 ? 'H' : x < 6 && y < 7 ? 'i' : 'h');
function ceSprite(look, dir, frame, noarm) {
  frame = frame | 0;
  const key = '' + dir + frame + (noarm ? 'n' : '') + JSON.stringify(look), hit = CE_SPR.get(key); if (hit) return hit;
  const kid = !!look.kid, side = dir === 2, back = dir === 1, fr = frame > 1 ? frame - 1 : 0, step = fr & 1;
  // 斗笠、草帽都叫 hat：帽色亮的（草的）畫斗笠，暗的是布巾幘
  const hc = rgb(look.hat || '#d9b45a'), hid = look.head === 'hat' && hc[0] + hc[1] > 230 ? 'douli' : ceAs('head', look.head, CE_HEADS) || 'short', bid = ceAs('body', look.body, CE_BODIES) || 'tunic', hd = CE_HEADS[hid], bd = CE_BODIES[bid], pal = cePal(look, hd, bid);
  const hand = !kid && !noarm && ceAs('hand', look.hand, CE_HAND), bkid = !kid && ceAs('back', look.back, CE_BACK), bk = CE_BACK[bkid];
  const out = ceBuf(), body = ceBuf(), dn = step, foot = kid ? 16 : 24, ty = kid ? 8 : 10;
  const stoop = look.build === 'stoop' ? 1 : 0, wide = look.build === 'stout' ? 1 : 0;
  const item = (f) => { const b = ceBuf(); f(b); ceMerge(out, b, OUT); };
  // 身體的列：跨步時上身低一格、裙襬那裡少一列，腳不動
  let rows = (kid ? CE_KID : bd)[side ? 's' : 'f'];
  if (back) rows = rows.map((r, i) => kid || bid === 'dress' || bid === 'robe' || bid === 'tunic' ? r.replace(i < 5 ? /[wS]/g : /w(?!w)/g, (c, x) => i > 12 ? c : 'c') : bid === 'apron' ? r.replace(i > 7 ? /[VwW]/g : /[wSVW]/g, i > 7 ? '.' : 'c') : bid === 'armor' ? r.replace(/[wS]/g, i ? 'm' : 'c') : bid === 'leather' ? r.replace(/[wS]/g, i ? 'l' : 'c') : bid === 'furcoat' && i > 1 && i < 8 ? r.replace(/f/g, 'c').replace(/F/g, 'C') : r);
  if (step && !kid) rows = rows.filter((r, i) => i !== 6);
  // 腿與腳
  const legs = kid || bd.leg, y0 = ty + 6 + dn - (kid ? 0 : 1), L = ceBuf();
  if (side) {
    const [near, far] = CE_SLEG[fr], up = (i) => fr === 2 && i || fr === 4 && !i ? 2 : 0;
    if (kid || !legs) { const f = (x, c, u) => { if (kid) cePut(L, pal[c === 'b' ? 'p' : 'P'], x - 1, foot - 3 - u, 3, 2); cePut(L, pal[c], x - 1, foot - (kid ? 1 : 0) - u, 4, kid ? 2 : 1); }, sx = (x) => 6 + Math.round((x - 6) * (kid ? .45 : .67));
      f(sx(far[4]), 'B', up(1) ? 1 : 0); f(sx(near[4]), 'b', up(0) ? 1 : 0); }
    else { if (fr) ceLegS(L, far, y0, foot, 0, pal, up(1)); ceLegS(L, near, y0, foot, 1, pal, up(0)); }
  } else for (const [x, lift] of [[4, fr === 3], [8, fr === 1]]) {
    if (legs && !kid) ceLegF(L, x, y0, foot - (lift ? 2 : 0), pal, x < 5);
    else { const u = lift ? 1 : 0; if (kid) cePut(L, pal[x < 5 ? 'p' : 'P'], x, foot - 3, 3, 2 - u); cePut(L, pal.b, x, foot - (kid ? 1 : 0) - u, 3, kid ? 2 : 1); cePut(L, pal.B, x + 2, foot - (kid ? 1 : 0) - u, 1, kid ? 2 : 1); }
  }
  if (legs && !kid && !side && !step) for (let y = 16; y < 19; y++) cePut(L, pal.D, 7, y);
  ceMerge(body, L);
  // 遠的那隻手（側身走路時）、身體、近的手
  const sl = kid ? 'n' : bd.sl, sh = (pts) => pts.map(([x, y]) => [x, y + dn]);
  const kArm = (pts) => [[pts[0][0] + (side ? 0 : 1), 9], [pts[1][0] + (side ? 0 : 1), 10], [pts[1][0] + (side ? 0 : 1), 11], [pts[pts.length - 1][0] + (side ? 0 : 1), 12]];
  if (side && step) ceArm(body, kid ? kArm(CE_SARM[fr === 1 ? 'fwd' : 'back']) : sh(CE_SARM[fr === 1 ? 'fwd' : 'back']), pal, sl, 1);
  const TB = ceBuf(); ceRows(TB, rows, pal, 0, ty + dn); if (side && !legs && step) { cePut(TB, pal[bid === 'dress' ? 'P' : 'W'], 2, 23, 11, 1); cePut(TB, pal[bid === 'dress' ? 'P' : 'C'], 11, 22, 1, 1); }
  ceMerge(body, TB, bd.leg && !kid ? pal.D : null, true);
  if (stoop) { cePut(body, pal.d, 3, 9 + dn, side ? 3 : 0, 3); cePut(body, pal.c, 4, 10 + dn, side ? 2 : 0, 3); }
  const hold = hand && 'hold';
  if (side) { if (!noarm) ceArm(body, kid ? kArm(CE_SARM[fr === 1 ? 'back' : fr === 3 ? 'fwd' : 'hang']) : sh(CE_SARM[hold || (fr === 1 ? 'back' : fr === 3 ? 'fwd' : 'hang')]), pal, sl, 0, 1); }
  else for (const r of [0, 1]) {   // r：畫面右邊那隻；背面時拿東西的手換到左邊
    const mine = hand && r === (back ? 0 : 1); if (noarm && r) continue;
    let pts = CE_FARM[mine ? 'hold' : fr === 1 ? (r ? 'fwd' : 'back') : fr === 3 ? (r ? 'back' : 'fwd') : 'hang'];
    if (bd.nar && !kid) pts = pts.map(([x, y], i) => [x + (i < 3 ? 1 : 0), y]);
    if (kid) pts = kArm(pts);
    ceArm(body, sh(r ? CE_MIR(pts) : pts), pal, sl);
  }
  if (bd.pad && !kid) ceRows(body, side ? ['.....22mM......', '.....2mmM......', '.....MMMM......', '.....mmmM......'] : ['..2mm.....mmM..', '.22mM.....2mMM.', '.MMMM.....MMMM.', '.mmM.......mmM.'], pal, 0, 10 + dn);
  if (wide && !kid) for (let y = 11; y < 21; y++) {   // 壯的：軀幹往兩邊各撐一格
    const o = y * CE_W, r = body.slice(o, o + CE_W); if (!side) for (let x = 0; x < 7; x++) body[o + x] = r[x + 1]; for (let x = 15; x > 8; x--) body[o + x] = r[x - 1];
  }
  // 頭
  const H = ceBuf(); let hr = hd[side ? 's' : 'f']; if (back) hr = hr.map((r, y) => y > 9 && hid !== 'long' ? CE_E : ceBackRow(r, y, hid));
  ceRows(H, kid ? hr.slice(1) : hr, pal, stoop, dn + stoop);
  if (!back && !kid) {
    const bs = look.beardStyle, by = dn + stoop, bx = stoop;
    if (bs === 'mustache') cePut(H, pal.H, side ? 9 : 6, 7 + by, side ? 1 : 3, 1);
    else if (bs === 'stubble') cePut(H, pal.S, side ? 7 : 5, 8 + by, side ? 3 : 1, 1);
    else if (bs) { cePut(H, pal.H, (side ? 9 : 6) + bx, 7 + by, side ? 1 : 3, 1); cePut(H, pal.h, (side ? 8 : 6) + bx, 8 + by, 3, bs === 'goatee' ? 1 : 2); cePut(H, pal.H, (side ? 9 : 7) + bx, 9 + by, 1, bs === 'long' ? 4 : 2); if (bs === 'full') cePut(H, pal.h, (side ? 7 : 5) + bx, 7 + by, 1, 2); }
    if (look.mask) { cePut(H, pal.r, side ? 7 : 5, 7 + by, side ? 4 : 5, 1); cePut(H, pal.A, side ? 7 : 6, 8 + by, 3, 1); }
  }
  if (!kid && look.paint && !back) { cePut(H, look.paint, side ? 7 : 5, 7 + dn); if (!side) cePut(H, look.paint, 9, 7 + dn); }
  ceMerge(body, H, hid === 'hood' ? pal.D : null, true);
  if (look.scarf && !kid) { const s = caTone('#a83c32'); cePut(body, s[1], 5, 9 + dn, side ? 4 : 5, 1); cePut(body, s[2], 5, 9 + dn, 2, 1); cePut(body, s[0], 5, 10 + dn, side ? 5 : 5, 1); if (side) { cePut(body, s[1], 2, 10 + dn, 3, 1); cePut(body, s[0], step ? 1 : 2, 11 + dn, 2, 1); } else cePut(body, s[1], back ? 5 : 9, 11 + dn, 1, 3); }
  if (bk && bk.st && !back) ceLine(body, pal.L, side ? 6 : 10, 10 + dn, side ? 9 : 5, 14 + dn);
  // 疊起來：身後的 → 身體 → 身前的
  const ht = (b) => { const [x, y] = side ? [13, 14] : back ? [1, 15] : [13 + wide, 15]; CE_HAND[hand](b, pal, back && hand !== 'spear' ? x - 1 : x, y + dn); };
  if (hand && back) item(ht);
  if (bk && !back && bk.f) item((b) => bk[side ? 's' : 'f'](b, pal));
  if (bk && bk.all && back) item((b) => bk.all(b, pal));
  ceMerge(out, body, OUT);
  if (bk && bk.all && !back) item((b) => bk.all(b, pal));
  if (bk && back && bk.b) item((b) => bk.b(b, pal));
  if (hand && !back) { item(ht); cePut(out, pal.s, side ? 13 : 13 + wide, (side ? 14 : 15) + dn); cePut(out, pal.S, side ? 12 : 12 + wide, (side ? 14 : 15) + dn); }
  // 吐氣：頭與胸低一格，腰上面那一列吃掉
  if (frame === 1) { const w = (kid ? 11 : 14) * CE_W; for (let k = w - 1; k >= CE_W; k--) out[k] = out[k - CE_W]; for (let k = 0; k < CE_W; k++) out[k] = null; }
  const [c, g] = mkc(CE_W, kid ? CE_KH : CE_H); out.forEach((v, k) => { if (v) R(g, v, k % CE_W, (k / CE_W) | 0, 1, 1); });
  CE_SPR.set(key, c); return c;
}

/* ---------- 接進畫面：開關開著才走這裡；躺著、睡著、野獸、妖照舊 ---------- */
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  const look = window.CE_TALL && !(e !== P && (e.down || e.st === 's')) ? e === P ? plook() : eLook(e) : null;
  if (!look || look.spr || look.mist || e.pw || !(CE_HEADS[look.head] || CE_AS.head[look.head]) || !look.body) return DE0(e, p, now);
  const isP = e === P, sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), dy = sy - 3 - Math.round(p[2]);
  if (e._seed === undefined) e._seed = Math.random() * 1000;
  const ap = taPose(e, now), wk = wklPose(e, ap, now, null, look), d0 = caPose(e, ap, ANIM.get(e.id), now, wk), f = d0 >> 2;
  const c = ceSprite(look, d0 & 3, ap ? 0 : f && f < 5 ? f + 1 : wk.b, !!ap && !ap.t.D.nohand), up = c.height - 16;
  if (!isP) seeRing(e, sx, sy, now);
  R(vg, 'rgba(20,16,30,.28)', sx + 2, sy + 11, 12, 2); R(vg, 'rgba(20,16,30,.28)', sx + 4, sy + 13, 8, 1);
  const fl = FLASH.get(e.id); if (fl) { if (fl < now) FLASH.delete(e.id); else if (((now / 55) | 0) % 2) return; }
  if (isP && P.shadow > 0) vg.globalAlpha = .55;
  vg.save(); if ((ap ? ap.t.fx : e.fx) < 0) { vg.translate(sx + 15, dy); vg.scale(-1, 1); } else vg.translate(sx, dy);
  if (ap && !ap.t.D.nohand) ceWork(c, ap, look, up); else vg.drawImage(c, 0, -up);
  vg.restore(); vg.globalAlpha = 1;
  if (isP) return;
  const ty = dy - up;   // 以下頭上的記號照 render.js drawEnt，跟著身高往上
  if (e.follow) R(vg, '#8fd07f', sx + 7, ty - 4, 2, 2);
  else if (e.k !== 'mon' && e.st === 'h') { R(vg, '#ff5a4a', sx + 7, ty - 7, 2, 4); R(vg, '#ff5a4a', sx + 7, ty - 2, 2, 1); }
  else if (e.st === 'f') R(vg, '#f2b441', sx + 7, ty - 4, 2, 2);
  if (e.k === 'mon') { foeMarks(e, sx, ty, now); seeBang(e, sx, ty, now); return; }
  actMarks(e, sx, ty, now);
  if (e.hp < e.mhp && e.st !== 's') { R(vg, '#0d141a', sx + 2, sy + 17, 12, 2); R(vg, e.hp / e.mhp > .4 ? '#8fd07f' : '#ee6a5c', sx + 2, sy + 17, Math.max(1, Math.round(12 * e.hp / e.mhp)), 2); }
}; }
// 做事的（簡單版）：工具照 anim.js 的每一格，從肩膀畫一條手臂過去；不彎腰
function ceWork(c, ap, look, up) {
  const [r, gx, gy, , , , , alt] = ap.fr, t = ap.t, tool = alt ? { id: alt, tint: 'fe' } : r === null ? null : t.tool, ts = tool && taSpr(tool.id, tool.tint, r), hy = gy + (t.lift || 0) - 2;
  if (ts && r === 6) vg.drawImage(ts.c, gx - ts.gx, hy - ts.gy);
  vg.drawImage(c, 0, -up);
  if (ts && r !== 6) vg.drawImage(ts.c, gx - ts.gx, hy - ts.gy);
  const H = t.D.held; if (H) { const hs = taSpr(H[0], 'fe', 0); vg.drawImage(hs.c, H[1] - hs.gx, H[2] - hs.gy - 2); }
  const k = caTone(look.body === 'bare' ? ceMute(SKIN[look.skin || 0], .22, .94) : ceMute(look.cloth || '#887a68', .38, 1.04)), y0 = 12 - up, n = Math.max(Math.abs(gx - 9), Math.abs(hy - y0)), at = (i) => [Math.round(9 + (gx - 9) * i / n), Math.round(y0 + (hy - y0) * i / n)];
  for (let i = 0; i < n; i++) { const [x, y] = at(i); R(vg, OUT, x - 1, y - 1, 3, 4); }
  for (let i = 0; i < n; i++) { const [x, y] = at(i); R(vg, k[1], x, y, 1, 1); R(vg, k[0], x, y + 1, 1, 1); }
  R(vg, OUT, gx - 1, hy - 1, 3, 3); R(vg, SKIN[look.skin || 0], gx, hy, 1, 1);
}
{ const D0 = draw; draw = function (now) {
  D0(now); if (!window.CE_GRADE) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = .42; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 1; ctx.fillStyle = '#b9bfcc'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.restore();
}; }
