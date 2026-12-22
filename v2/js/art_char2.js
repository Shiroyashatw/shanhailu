'use strict';
/* V2-5A 小人的三個方向與走路的格：頭、身體的背面與側面的像素圖（正面在 art.js 的 HEADS／BODIES 與 art_char.js 的 CH_HEADS／CH_BODIES）、
 * 側身的手臂與腳、手上背上的東西側身怎麼拿、臉上的東西側身畫在哪、三階的顏色。畫的流程在 art_char.js 的 chDraw。
 * 方向的寫法（charSprite(look, dir)）：假值 0 正面、1／true 背面、2／'side' 側面（臉朝右）；走路的格＋4×格數（1 跨步、2 併腳、3 換腳跨步、4 併腳、5 側身站著衣襬動一下、6 側身不畫近的那隻手）。
 * 頭 9 列（y 0–8），前面多的列往上凸；身體 7 列（y 9–15），側身的身體不含手臂。字母見 art_char.js 檔頭。 */

function caDir(d) { return d === 'side' ? 2 : d | 0; }

/* ---------- 三階：暗的往紫、亮的往黃 ---------- */
const CA_TONE = new Map();
function caTone(hex) {
  let t = CA_TONE.get(hex); if (t) return t;
  const c = rgb(shade(hex, 1)), mix = (f, to, a) => '#' + c.map((v, i) => Math.max(0, Math.min(255, Math.round(v * f * (1 - a) + to[i] * a))).toString(16).padStart(2, '0')).join('');
  CA_TONE.set(hex, t = [mix(.76, [62, 44, 92], .12), hex, mix(1.12, [255, 236, 180], .16)]); return t;
}
const CA_SKT = new Map();
function caSkin(hex) {   // 皮膚的暗階往紅，不往紫（往紫像瘀青）
  let t = CA_SKT.get(hex); if (t) return t;
  CA_SKT.set(hex, t = [chMix(shade(hex, .84), '#a04850', .14), hex, chMix(hex, '#fff2d8', .42)]); return t;
}

/* ---------- 頭 ---------- */
const CA_N = '................', CA_T = '....oooooooo....', CA_TS = '....ooooooo.....';
// 背面共用：髮頂三列、後腦三列、露一點後頸
const CA_BH = ['...ohiiihhhho...', '..ohiihhhhhhho..', '..ohihhhhhhhHo..'], CA_BL = ['..ohhihhhhhhHo..', '..ohhihhhhHhHo..', '..oHhhHhhHhHHo..', '...oHHsssSHHo...'];
const CA_BB = ['..osssssssssSo..', '..ossssssssSSo..', '..osssSSSssSSo..', '...oSSsssSSSo...'];
// 側面共用：髮頂、眼睛、鼻子、下巴
const CA_SH = ['...ohiihhhho....', '..ohiihhhhhho...', '..ohihhhhhhho...'], CA_SF = ['..ohhhHssseso...', '..oHhhSussEss...', '...oHHSssssSo...'], CA_S5 = '..ohhhhhSSSSo...';
const CA_HB = {
  short: [CA_N, CA_T, ...CA_BH, ...CA_BL],
  long: [CA_N, CA_T, ...CA_BH, '..ohhihhhhhhHo..', '..ohihhhhHhhHo..', '..ohihhhhHhhHo..', '..ohhhihhhhHHo..'],
  bald: [CA_N, CA_T, '...ouuussssso...', '..ouuussssssSo..', '..ousssssssSSo..', ...CA_BB],
  beard: [CA_N, CA_T, '...ouuussssso...', '..ouuussssssSo..', '..ousssssssSSo..', '..ohssssssssHo..', '..ohhsssssSHHo..', '..ohhhhhhhHHHo..', '...oHHsssSHHo...'],
  hood: [CA_N, CA_T, '...ocdddcccCo...', '..ocddcccccCCo..', '..ocdccccccCCo..', '..ocdcccCccCCo..', '..ocdcccCccCCo..', '..occcccCccCCo..', '...oCccccCCCo...'],
  helmet: ['.......oo.......', '....ooo2mooo....', '...om222mmmMo...', '..om22mmmmmmMo..', '..oMMMMMMMMMMo..', '..om2mmmmmmMMo..', '..om2mmmmmmMMo..', '..ommMmmMmmMMo..', '...oMMMMMMMMo...'],
  hat: ['.....oooooo.....', '....oxxyyyYo....', '....oxyyyyYo....', '.oooYYYYYYYYooo.', '.oxxyyyyyyyyYYo.', '..oohhhhhhhHoo..', ...CA_BL.slice(1)],
  bun: ['......oooo......', '....oohiHhoo....', '...ohohiHhoho...', '..ohhhooooHhho..', ...CA_BH.slice(2), ...CA_BL],
  skull: [CA_N, CA_T, '...oVVVwwwwWo...', '..oVVwwwwwwwWo..', '..oVwwwwwwwwWo..', '..oVwwwwwwwwWo..', '..owwwwWwwwWWo..', '..owwwwwwwWWWo..', '...oWWWWWWWWo...'],
  topknot: ['.....oHyyHo.....', CA_T, '...ohiihhhhho...', '..ohihhhhhhhHo..', '..ohhhihhhhhHo..', ...CA_BL],
  pony: [CA_N, CA_T, CA_BH[0], CA_BH[1], '..ohhhhyYhhhHo..', '..ohhhoiHohhHo..', '..ohHhohHoHhHo..', '..oHhhoiHohHHo..', '...oHsohHosHo...'],
  braid: [CA_N, CA_T, ...CA_BH, CA_BL[0], '..ohhhhiHhhhHo..', '..oHhhoiHohhHo..', '...oHHohiohHo...'],
  twin: ['.ohiho....ohiho.', '.ohhHooooooihHo.', '..oyohiHhhhoyo..', '..ohiihHhhhhho..', '..ohihhHhhhhHo..', '..ohhhhHhhhhHo..', '..ohhihHhhhHHo..', '..oHhhhHhhHHHo..', '...oHHsssSHHo...'],
  kerchief: [CA_N, CA_T, '...oxxyyyyyYo...', '..oxxyyyyyyyYo..', '..oxYYYYYYYYYo..', '..ohhhhyYhhhHo..', '..ohhhyooYhhHo..', '..oHhhhyYhHHHo..', CA_BL[3]],
  douli: ['.ooxxyyYyyyYYoo.', 'oxxyyYyyyyYyyYYo', 'oYYYYYYYYYYYYYYo', '.ooohhhhhhhhooo.', '..ohihhhhhhhHo..', ...CA_BL],
  cap: ['......orro......', CA_T, '...oxxyYyyyYo...', '..oxxyyYyyyyYo..', '..oxYYYYYYYYYo..', ...CA_BL],
  futou: ['....oKKkkkko....', '...oK8Kkkkkko...', 'ooooKkkkkkkkoooo', 'K8KKkkkkkkkkKKKk', 'ooookkkkkkkkoooo', ...CA_BL],
  crown: ['.....ohiHHo.....', CA_T, '...ohiihhhhho...', '..ohihhhhhhhHo..', '..ohhhihhhhhHo..', ...CA_BL],
  furcap: ['....oxxyyyYo....', '...oxxyyyyyYo...', '..oxyyyyyyyyYo..', '.o5fffffffffFFo.', '.of5ffFffFffFFo.', '..ofyyyyyyyYFo..', '..ofyyyyyyyYFo..', '..oFfyyyyyYFFo..', '...oFFffffFFo...'],
  turban: ['...oxxyyYyyyo...', '..oxxyyYyyyyYo..', '.oxyyYyyyyYyyYo.', '.oYxyyyYyyyyYYo.', '..oYYYYYYYYYYo..', '..ohhhyYhhhhHo..', '..ohhhyYhhhhHo..', '..oHhhyYhhHHHo..', '...oHHyYsSHHo...'],
  veil: [CA_N, CA_T, ...CA_BH, CA_BL[0], CA_BL[1], '..oxyyyyyyyYYo..', '...oHhyYhhHHo...'],
  nuo: ['...oNo....oNo...', CA_T, ...CA_BH, '..oNNNNnNNNNNo..', ...CA_BL.slice(1)],
  band: ['....o.o..o.o....', '...ohoihohoho...', '...ohiihhhhho...', '..ohihhhhhhhHo..', '..oxxyyyyyyyYo..', '..ohhhhyYhhhHo..', '..ohhhyoYhhhHo..', '..oHhhYohYhHHo..', CA_BL[3]],
  tonsure: [CA_N, CA_T, '...ouuussssso...', '..osuDsDsDssSo..', '..ousDsDsDssSo..', ...CA_BB],
  wild: ['...oho.oio.oho..', '..ohihohhhohhho.', '.ohiihhhhhhhhhHo', 'ohihhhhhhhhhHHo.', '.ohhhhihhhhhHHo.', '.oHhhhihhHhhHo..', '.ohhihhhhHhhHHo.', '.oHhhHhhihHhHho.', '.oHoHhHhHHhHoHo.']
};
const CA_HBOV = {   // 垂到背上的
  long: ['..ohhihhhhHhHo..', '..oHhhhHhhhHHo..', '...oHhHhhHhHo...', '....oooooooo....'], hood: ['...ocdcccCCCo...'],
  pony: ['......oiHo......', '......ohHo......', '......oHHo......', '.......oo.......'], braid: ['......oiHo......', '......ohho......', '......oHio......', '......oiHo......', '......oyyo......', '.......oo.......'],
  veil: ['......oyYo......', '......oyYo......', '.......oo.......'], turban: ['......oyYo......', '......oYYo......', '.......oo.......'], wild: ['.oHo........oHo.', '..o..........o..']
};
const CA_HS = {
  short: [CA_N, CA_TS, ...CA_SH, '..ohhhhhhssso...', ...CA_SF],
  long: [CA_N, CA_TS, ...CA_SH, '..ohhhhhhhsso...', '..ohihhHsseso...', '..ohihhHssEss...', '..ohhhhHsssSo...'],
  bald: [CA_N, CA_TS, '...ouuusssso....', '..ouuusssssso...', '..ousssssssso...', '..ossssssssso...', '..osssSssseso...', '..oSssSussEss...', '...oSSSssssSo...'],
  beard: [CA_N, CA_TS, '...ouuusssso....', '..ouuusssssso...', '..ousssssssso...', '..ohhssssssso...', '..ohhhSssseso...', '..oHhhhhssEss...', '...oHhhhhhhHo...'],
  hood: [CA_N, CA_TS, '...ocddcccco....', '..ocddccccCco...', '..ocdcccccCCo...', '..ocdcccCCSSo...', '..occccCSSeSo...', '..occccCSssSS...', '...oCccCCSSo....'],
  helmet: ['......oo........', '....oo2mooo.....', '...om22mmmMo....', '..om22mmmmmMo...', '..oMMMMMMMMMMo..', '..om2mMMSSSSo...', '..om2mmMsseso...', '..ommmmMssEss...', '..oMMMMMsssSo...'],
  hat: ['.....ooooo......', '....oxxyyyo.....', '....oxyyyYo.....', '.oooYYYYYYoooo..', '.oxxyyyyyyyyYYo.', '..oohhhSSSSoo...', ...CA_SF],
  bun: ['...ooo..........', '..ohiHooooo.....', '..oHhHhiihho....', '..oohhiihhhho...', '..ohihhhhhsso...', '..ohhhhhsssso...', ...CA_SF],
  skull: [CA_N, CA_TS, '...oVVVwwwwo....', '..oVVwwwwwwwo...', '..oVwwwwwwwwo...', '..oVwwwwoooWo...', '..owwwwWoooWo...', '..owwwWwwwowo...', '...oWWwwowowo...'],
  topknot: ['.....oooo.......', '....ohiHHo......', '....oHyyHo......', CA_TS, '...ohiihhhho....', '..ohihhhhhhho...', '..ohhhhhhhhso...', '..ohhhhhsssso...', ...CA_SF],
  pony: [CA_N, CA_TS, CA_SH[0], CA_SH[1], '.oyhihhhhhhho...', 'ohyhhhhhhssso...', 'oihohhHssseso...', 'ohHoHhSussEss...', 'oHHoHHSssssSo...'],
  braid: [CA_N, CA_TS, ...CA_SH, '..ohhhhhhhsso...', '..ohhhHssseso...', '..ohhhSussEss...', '...ohhSssssSo...'],
  twin: ['....ooo.........', '...ohiho........', '...ohhHoooo.....', '...oyyhihhho....', CA_SH[1], CA_SH[2], '..ohhhhhhssso...', ...CA_SF],
  kerchief: [CA_N, CA_TS, '...oxxyyyyYo....', '..oxxyyyyyyYo...', '.oyYYYYYYYYYo...', 'oyYohhhSSSSSo...', '.oohhhHssseso...', ...CA_SF.slice(1)],
  douli: ['.......oo.......', '.....ooxYoo.....', '...ooxxyyYYoo...', '.ooxxyyYyyyYYoo.', 'oxxyyYyyyyYyyYYo', 'oYYYYYYYYYYYYYYo', '.oooHHHHHHHHooo.', '..ohhhhhSSSSo...', '..ohhhhSSSSSo...', ...CA_SF],
  cap: ['......oo........', '.....orro.......', CA_TS, '...oxxyYyyYo....', '..oxxyyYyyyYo...', '..oxYYYYYYYYo...', CA_S5, ...CA_SF],
  futou: ['.....ooooo......', '....oK8kkko.....', '....oKKkkko.....', '...oK8Kkkkko....', '..oK8kkkkkkko...', 'oKKKkkkkkkkgo...', '.oookkkkkkkko...', CA_S5, ...CA_SF],
  crown: ['.....oooo.......', '....ovggGo......', '..vvoGgGgovv....', '....ohiHHo......', CA_TS, '...ohiihhhho....', '..ohihhhhhhho...', '..ohhhhhhhhso...', '..ohhhhhsssso...', ...CA_SF],
  furcap: ['....oooooo......', '...oxxyyyYo.....', '...oxxyyyyYo....', '..oxyyyyyyyYo...', '.o5fffffffffFo..', '.of5ffFffFffFo..', '..oyyyffSSSSo...', '..oyyYfFsseso...', '..oYyYfFssEss...', '...oYYfFsssSo...'],
  turban: [CA_TS, '...oxxyyYyyo....', '..oxxyyYyyyyo...', '.oxyyYyyyyYyyo..', '.oYxyyyYyyygYo..', '..oYYYYYYYYYo...', '..oyhhhhSSSSo...', '..oYhhHssseso...', '..oYHhSussEss...', CA_SF[2]],
  veil: [CA_N, CA_TS, ...CA_SH, '..ohhhhhhssso...', CA_SF[0], '..oYYYyxyyyyyo..', '...oHHYyyyyYo...'],
  nuo: ['..oo.....oo.....', '..o7o....o7o....', '...oNo..oNo.....', CA_TS, '...ohiihhnno....', '..ohiihho77no...', '..ohihhoNNNno...', '..ohhhho7vvno...', '..oNNNNonvonNo..', '..oHhhhonnrnNo..', '...oHHHoNvovo...'],
  band: ['...o.o..o.......', '...ohoihooo.....', '...ohiihhhho....', '..ohihhhhhhho...', '.oyxxyyyyyyYo...', 'oYohhhhhsssso...', '.oohhhHssseso...', ...CA_SF.slice(1)],
  tonsure: [CA_N, CA_TS, '...ouuusssso....', '..ouDsDsDssso...', '..ousDsDsssso...', '..ossssssssso...', '..osssSssseso...', '..oSssSussEss...', '...oSSSssssSo...'],
  wild: ['....o..o..o.....', '...oho.oioho....', '..ohihohhhho....', '.ohiihhhhhhho...', 'ohihhhhhhhhho...', '.ohhhihhHhhso...', '.oHhihhHssHso...', '.ohhhhHssseso...', '.oHhhhSussEss...', '.oHoHHSssssSo...']
};
const CA_HSOV = {   // 側面垂下來的（髮尾、鬍子、面紗）
  long: ['..ohhihHo.......', '..oHhhHHo.......', '...oHhHo........', '....oo..........'], beard: ['.....oohhhHo....', '.......ooo......'], hood: ['...oCcccCCo.....'],
  pony: ['oHho............', '.oHo............', '..o.............'], braid: ['...oiHo.........', '...ohho.........', '...oHio.........', '...oyyo.........', '....oo..........'],
  veil: ['.......oxyyYo...', '.......oyyYo....', '........oYo.....', '.........o......'], wild: ['.oHo............', '..o.............']
};
const CA_SWAY = { long: 1, pony: 1, braid: 1, wild: 1 };   // 側身站著時髮尾會動的

/* ---------- 身體：背面、側面。sl 手臂的料子（c 衣、s 膚、w 骨、0 不畫手臂）；fore 小臂露出來、cuff 毛袖口、pad 肩甲；bare 光腳；wrap 綁腿 ---------- */
const CA_LEG = ['....oppooPPo....', '....obbooBBo....'], CA_HEM = '...oooooooooo...', CA_HEMS = '....oooooooo....';
const CA_BBK = {
  tunic: [CA_T, '...oddccccCCo...', '..oddccCcccCCo..', '..osdccCcccCso..', '...oCcCCCcCCo...', ...CA_LEG],
  dress: [CA_T, '...oddccccCCo...', '..oddccCcccCCo..', '..osdCcCccCCso..', '..odccccCccCCo..', '..oCcCCcCCcCCo..', CA_HEM],
  apron: [CA_T, '...odVccccWCo...', '..oddVccccWCCo..', '..osdcVccWcCso..', '...oLLLwWLLLo...', '....opwooWPo....', CA_LEG[1]],
  robe: [CA_T, '...oddccccCCo...', '..oddccCcccCCo..', '..osdccCcccCso..', '..odcccCcccCCo..', '..oCcCCCCcCCCo..', CA_HEM],
  armor: [CA_T, '...om22mmmMMo...', '..ocm2mMmmmMCo..', '..osmMmMmMmMso..', '...ocCcCcCcCo...', ...CA_LEG],
  bones: [CA_T, '....oVwwwwWo....', '..owoWowwoWowo..', '..owoVwwwwWowo..', '....oowwWWoo....', '....owwooWWo....', '....owwooWWo....'],
  short: [CA_T, '...oddccccCCo...', '..osddcCccCCso..', '..oscLLLLLLCso..', '...o1ppppPPPo...', '....ovFoovFo....', CA_LEG[1]],
  gown: [CA_T, '...oddccccCCo...', '..oddccCcccCCo..', '..osdccCcccCso..', '...oddcCccCCo...', '...oCccCcCCCo...', CA_HEM],
  vest: [CA_T, '...oVwwwwwwWo...', '..ocVwwWwwwWCo..', '..osVwwWwwwWso..', '...oWWWWWWWWo...', ...CA_LEG],
  furcoat: ['...o5ffffffFo...', '..odcffffFFcCo..', '..oddccCcccCCo..', '.o5fdccCcccCfFo.', '..of5ffffffFFo..', ...CA_LEG],
  leather: [CA_T, '...o4bllLLbLo...', '..od4lbllbLLCo..', '..osLllbbLLLso..', '...obbbbbbbbo...', ...CA_LEG],
  plate: ['..oooooooooooo..', '.o22mommmmoMMMo.', '.oMMMo2mmMoMMMo.', '..oso2mMmmMoso..', '...oMmcMMcmMo...', '....omMooMMo....', CA_LEG[1]],
  kasaya: [CA_T, '...o3qqqqqQCo...', '..o3qqqqqqQcCo..', '..os3qqqqQccso..', '...o3qqqqqqQo...', '...oqQqqQqQQo...', CA_HEM],
  rag: [CA_T, '...odccCcccCo...', '..odccccczzCCo..', '..osczzccczCso..', '...oCCoCcCoCo...', '....opSoosPo....', '....osSoosSo....'],
  silk: [CA_T, '...oVwwwwwwWo...', '..oddccCcccCCo..', '..osaaaaaAAAso..', '..odccCccCcCCo..', '..oVwwwwwwwwWo..', CA_HEM],
  bare: [CA_T, '...ouusSsssSo...', '..ouussSssssSo..', '..osSusSsssSso..', '...oaaaaaAAAo...', ...CA_LEG],
  skirt: [CA_T, '...oddccccCCo...', '..oddccCcccCCo..', '..osVwwwwwWWso..', '...o1pppppPPo...', '..o1pPppPppPPo..', CA_HEM],
  cloak: ['..oooooooooooo..', '.oVwwwwwwwwwWWo.', '.oVwwwWwwwWwwWo.', '.oVwwwWwwwWwwWo.', '.oWwwWwwwWwwWWo.', '..oWwWwwWwWWWo..', CA_LEG[1]],
  suoyi: ['...o6tttttTTo...', '..o6tTttttTtTo..', '.o6ttTtttTttTTo.', '.otTtTtTtTtTtTo.', '..oToToToTToTo..', ...CA_LEG],
  kid: ['....oooooooo....', '....odcccCCo....', '....osccCCso....', '.....obbBBo.....']
};
const CA_C3 = '....odccccCo....';
const CA_BSD = {
  tunic: { sl: 'c', r: [CA_HEMS, CA_C3, CA_C3, CA_C3, '....oCcCCCCo....'] },
  dress: { sl: 'c', r: [CA_HEMS, CA_C3, CA_C3, '....oCccCCCo....', '...odccccccCo...', '...oCcCCcCCCo...', CA_HEMS] },
  apron: { sl: 'c', r: [CA_HEMS, '....odccVwWo....', '....odccVwWo....', '....odccVwWo....', '....oLLLVwWo....'] },
  robe: { sl: 'c', r: [CA_HEMS, '....odcccwWo....', '....odcccwWo....', '....odcccwWo....', '...odcccccwWo...', '...oCcCCcCwWo...', CA_HEMS] },
  armor: { sl: 'c', r: [CA_HEMS, '....om22mmMo....', '....om2mmMMo....', '....omMmMmMo....', '....ocCcCcCo....'] },
  bones: { sl: 'w', r: [CA_HEMS, '.....oVwwWo.....', '.....owowoo.....', '.....oVwwWo.....', '.....oowWoo.....'], leg: 'w' },
  short: { sl: 'c', fore: 1, wrap: 1, r: [CA_HEMS, CA_C3, CA_C3, '....oLLLLLLo....', '....o1pppPPo....'] },
  gown: { sl: 'c', r: [CA_HEMS, '....odccccVo....', CA_C3, CA_C3, '....odcccCCo....', '....oCccCCCo....', CA_HEMS] },
  vest: { sl: 'c', r: [CA_HEMS, '....oVwwwwWo....', '....oVwwwwWo....', '....oVwwwwWo....', '....oWWWWWWo....'] },
  furcoat: { sl: 'c', cuff: 1, r: ['....o5ffffFo....', '....odccccfo....', '....odccccFo....', '....odccccfo....', '...of5ffffFFo...'] },
  leather: { sl: 'c', r: [CA_HEMS, '....o4lbllLo....', '....o4llbLLo....', '....oLllLbLo....', '....obbbbbgo....'] },
  plate: { sl: 'c', pad: 1, r: [CA_HEMS, '....o2mmmMMo....', '....o2mmmMMo....', '....ommmmMMo....', '....oMmcMcMo....'] },
  kasaya: { sl: 'c', r: [CA_HEMS, '....oq3qqqQo....', '....o3qqqqQo....', '....o3qqqqQo....', '....o3qqqgQo....', '....oqQqQqQo....', CA_HEMS] },
  rag: { sl: 'c', bare: 1, r: [CA_HEMS, '....odczccCo....', '....odczzcCo....', '....occczCCo....', '....oCoCcoCo....'] },
  silk: { sl: 'c', r: [CA_HEMS, '....odcccVwo....', '....odccVwCo....', '....oaaaaAAo....', '...odccCccCCo...', '...oVwwwwwwWo...', CA_HEMS] },
  bare: { sl: 's', r: [CA_HEMS, '....ousssuso....', '....oussssSo....', '....oussSsSo....', '....oaaaaAAo....'] },
  skirt: { sl: 'c', r: [CA_HEMS, CA_C3, CA_C3, '....oVwwwWWo....', '....o1ppppPo....', '...o1pPppPpPo...', CA_HEMS] },
  cloak: { sl: 0, r: [CA_HEMS, '...oVwwwwwWgo...', '..oVwwwWwwWcCo..', '..oVwwwWwwWcCo..', '..oWwwWwwWWoo...'] },
  suoyi: { sl: 0, r: ['....o6tttTTo....', '...o6tTttTtTo...', '..o6tTttTttTTo..', '..otTtTtTtTtTo..', '...oToToToTTo...'] }
};
// 側身的腳（y 14、15）：站、跨步、併腳、換腳跨步、併腳；近的那隻 p／b、遠的 P／B
const CA_LEGS = [['.....oppPo......', '.....obbbBo.....'], ['....oPPoppo.....', '...oBBo.obbo....'], ['.....oppPo......', '....oBobbo......'], ['....oppoPPo.....', '...obbo.oBBo....'], ['.....oPppo......', '....oboBBo......']];
// 長衣底下露出的鞋：[x, 寬, 遠的那隻嗎]…（y 15）；0 正面背面、2 側面，照格數
const CA_FEET = { 0: [[6, 1, 0, 9, 1, 1], [5, 2, 0], 0, [9, 2, 1]], 2: [[7, 3, 0], [4, 1, 1, 9, 3, 0], [7, 2, 0], [4, 1, 0, 9, 3, 1], [7, 2, 1]] };
// 小孩：y 12–15 四列，正面、側面各自的格
const CA_KID = {
  0: { 1: [CA_T, '....osccCCCo....', '....oCccCCso....', '.....obboo......'], 3: [CA_T, '....odcccCso....', '....osccCCCo....', '......oobBo.....'] },
  2: [['.....oooooo.....', '.....odccCo.....', '.....odsCCo.....', '.....obbBo......'], ['.....oooooo.....', '.....odccCo.....', '.....odcCso.....', '....oBoobbo.....'], ['.....oooooo.....', '.....odccCo.....', '.....odsCCo.....', '.....oobbo......'], ['.....oooooo.....', '.....odccCo.....', '.....oscCCo.....', '....obooBBo.....'], ['.....oooooo.....', '.....odccCo.....', '.....odsCCo.....', '.....ooBBo......']]
};

/* ---------- 側身的手臂：[x, y, 色]…；0 亮、1 中、2 暗（衣），s 手、S 手的暗面、o 外框 ---------- */
const CA_ARM = {
  hang: [[7, 10, 0], [8, 10, 1], [6, 11, 2], [7, 11, 0], [8, 11, 1], [9, 11, 2], [6, 12, 2], [7, 12, 'x'], [8, 12, 'X'], [9, 12, 2], [7, 13, 's'], [8, 13, 'S']],
  fwd: [[7, 10, 0], [8, 10, 1], [7, 11, 2], [8, 11, 0], [9, 11, 1], [8, 12, 2], [9, 12, 'x'], [10, 12, 'X'], [11, 11, 's'], [11, 12, 's'], [12, 11, 'o'], [12, 12, 'o'], [11, 13, 'o'], [11, 10, 'o']],
  back: [[7, 10, 0], [6, 10, 1], [7, 11, 2], [6, 11, 0], [5, 11, 1], [6, 12, 2], [5, 12, 'x'], [4, 12, 's'], [4, 11, 'o'], [3, 12, 'o'], [4, 13, 'o']],
  hold: [[7, 10, 0], [8, 10, 1], [7, 11, 2], [8, 11, 0], [9, 11, 1], [10, 11, 'x'], [11, 11, 'x'], [8, 12, 2], [9, 12, 2], [10, 12, 2], [12, 11, 's'], [11, 10, 'o'], [12, 10, 'o'], [11, 12, 'o'], [12, 12, 'o']]
};
// 跨步時另一隻手在身體另一側露出一點
const CA_FAR = { 1: [[3, 12, 'o'], [4, 12, 'S'], [4, 11, 'o'], [4, 13, 'o']], 3: [[12, 12, 'o'], [11, 12, 'S'], [11, 11, 'o'], [11, 13, 'o']] };
// 自己帶特別手勢的東西側身時移一格，免得桿子貼在臉上
const CA_HDX = { staff: 1, cane: 1, broom: 1, hoe: 1, spear: 1, sword: 1, flag: 1 };
function caArm(g, list, pal, sd, dy) {
  const k = sd.sl === 's' ? ['u', 's', 'S'] : sd.sl === 'w' ? ['V', 'w', 'W'] : ['d', 'c', 'C'], X = sd.fore ? ['s', 'S'] : sd.cuff ? ['5', 'F'] : [k[1], k[2]];
  for (const [x, y, t] of list) R(g, pal[typeof t === 'number' ? k[t] : t === 'x' ? X[0] : t === 'X' ? X[1] : t], x, y + dy, 1, 1);
}

/* ---------- 背上的東西側身的樣子（畫在身體後面，貼著背，x 0–5） ---------- */
const CA_BACKS = {
  basket: (g) => { R(g, OUT, 0, 4, 6, 10); R(g, OUT, 1, 14, 4, 1); R(g, CH_FIX.t, 1, 5, 4, 8); R(g, '#efd488', 0, 4, 6, 1); R(g, '#efd488', 1, 5, 1, 8); for (let y = 7; y < 13; y += 2) R(g, CH_FIX.T, 1, y, 5, 1); },
  pack: (g) => { R(g, OUT, 0, 7, 6, 7); R(g, OUT, 1, 6, 4, 1); R(g, '#a8987a', 1, 8, 4, 5); R(g, '#c8b898', 1, 8, 2, 2); R(g, '#8a7a5a', 1, 12, 4, 1); R(g, '#5a3a22', 1, 10, 4, 1); },
  bow: (g) => { chLine(g, 1, 1, 0, 7, WOOD[2]); chLine(g, 0, 7, 2, 14, WOOD[2]); R(g, OUT, 2, -1, 4, 13); R(g, '#7a5232', 3, 3, 2, 8); R(g, '#a07448', 3, 3, 1, 8); R(g, '#e6dfcf', 3, -1, 1, 3); R(g, '#c2402e', 4, 0, 1, 2); },
  sword: (g) => { chLine(g, 4, 4, 1, 14, '#5a4a5a'); R(g, OUT, 3, -1, 4, 6); R(g, '#5a2a22', 4, 0, 2, 3); R(g, '#c2402e', 5, -1, 1, 1); R(g, '#d9b45a', 3, 4, 3, 1); },
  spear: (g) => { chLine(g, 5, -2, 1, 15, WOOD[2]); R(g, OUT, 4, -6, 4, 5); R(g, STEEL[2], 5, -5, 1, 3); R(g, STEEL[1], 6, -6, 1, 4); R(g, '#c8302a', 4, -2, 3, 2); },
  shield: (g) => { R(g, OUT, 1, 6, 5, 10); R(g, OUT, 0, 8, 6, 6); R(g, '#8a5c34', 2, 7, 3, 8); R(g, '#a87446', 1, 8, 2, 5); R(g, STEEL[1], 1, 10, 4, 1); R(g, STEEL[2], 0, 10, 1, 2); },
  box: (g) => { R(g, OUT, 0, -2, 7, 16); R(g, '#7a5232', 1, -1, 5, 14); R(g, '#a07448', 1, -1, 2, 14); R(g, '#4a3020', 1, 3, 5, 1); R(g, '#4a3020', 1, 8, 5, 1); R(g, OUT, 0, -4, 8, 3); R(g, '#7a5232', 0, -3, 7, 1); },
  bundle: (g) => { R(g, OUT, 0, -3, 7, 17); for (let x = 1; x < 6; x++) { R(g, x & 1 ? WOOD[2] : WOOD[1], x, -2 + (x * 3 % 3), 1, 14); R(g, WOOD[0], x, -2 + (x * 3 % 3), 1, 1); } R(g, OUT, 2, -4, 2, 1); R(g, WOOD[2], 3, -3, 1, 3); R(g, '#c8a868', 1, 2, 5, 1); R(g, '#c8a868', 1, 9, 5, 1); },
  qin: (g) => { for (let i = 0; i < 2; i++) chLine(g, 5 - i, -4, 1 - (i ? 0 : 0), 14, '#5a3a5a'); chLine(g, 5, -4, 1, 14, '#8a6a8a', 0); R(g, '#d9b45a', 3, 4, 2, 1); R(g, '#c2402e', 6, -4, 1, 3); }
};
CA_BACKS.pl_staff = (g) => chLine(g, 5, -3, 1, 14, WOOD[2]);
CA_BACKS.pl_axe = (g) => { chLine(g, 4, 0, 1, 14, WOOD[1]); R(g, OUT, 2, -4, 6, 6); R(g, STEEL[1], 3, -3, 4, 4); R(g, STEEL[2], 6, -3, 1, 4); R(g, STEEL[0], 3, 0, 3, 1); };
CA_BACKS.pl_hammer = (g) => { chLine(g, 4, 1, 1, 14, WOOD[1]); R(g, OUT, 1, -3, 6, 5); R(g, STEEL[1], 2, -2, 4, 3); R(g, STEEL[2], 2, -2, 4, 1); R(g, STEEL[0], 2, 0, 4, 1); };
const CA_GCB = { sword: [3, 4, 3, 1], spear: [4, -2, 3, 1], bow: [3, 5, 2, 1], pl_staff: [5, -3, 1, 2], pl_axe: [6, -3, 1, 2], pl_hammer: [2, -2, 1, 1, 5, 0, 1, 1] };
const CA_STRAP = { basket: '#5a3a22', pack: '#5a3a22', bow: '#5a3a22', sword: '#3a2a22', box: '#5a3a22', bundle: '#8a6a3a', qin: '#5a3a22' };   // 肩上的背帶

/* ---------- 側身的臉（眼在 (10, 6–7)、鼻在 (12, 7)、耳在 (6, 7)） ---------- */
function caFace(g, look, head, pal) {
  const r6 = head.rows[head.top + 6]; if (!r6 || r6[10] !== 'e') return;
  const S = pal[r6[9]] || pal.s, D = pal.S, B = pal.h, BH = pal.H;
  if (look.eye === 'narrow') { if (head.rows[head.top + 7][10] === 'E') R(g, S, 10, 6, 1, 1); }
  else if (look.eye === 'wide') R(g, '#f4f0e6', 11, 6, 1, 2);
  else if (look.eye === 'closed') { R(g, S, 10, 6, 1, 1); R(g, OUT, 9, 7, 2, 1); }
  if (look.brow === 'thick') R(g, BH, 9, 5, 3, 1); else if (look.brow === 'thin') R(g, BH, 10, 5, 1, 1);
  if (look.wrinkle) { R(g, D, 9, 8, 1, 1); R(g, D, 8, 6, 1, 1); }
  if (look.paint) { R(g, look.paint, 8, 7, 1, 2); R(g, look.paint, 11, 5, 1, 1); }
  if (look.scar) { R(g, '#b85a52', 9, 5, 1, 1); R(g, '#b85a52', 9, 6, 1, 1); R(g, '#b85a52', 8, 7, 1, 1); }
  if (look.mole) R(g, '#4a2a22', 9, 8, 1, 1);
  if (look.dirty) { R(g, '#7a7068', 8, 7, 1, 1); R(g, '#7a7068', 8, 8, 2, 1); }
  const bs = look.beardStyle;
  if (bs === 'stubble') { const st = chMix(pal.s, BH, .45); for (const [x, y] of [[7, 8], [9, 8], [10, 8], [8, 7]]) R(g, st, x, y, 1, 1); }
  else if (bs === 'mustache') { R(g, BH, 10, 8, 2, 1); R(g, BH, 9, 8, 1, 1); }
  else if (bs === 'goatee') { R(g, OUT, 9, 8, 4, 3); R(g, B, 10, 8, 2, 2); R(g, BH, 11, 8, 1, 2); }
  else if (bs === 'full' || bs === 'long') {
    R(g, B, 7, 7, 2, 1); R(g, BH, 6, 7, 1, 1); R(g, B, 6, 8, 6, 1); R(g, BH, 9, 8, 1, 1);
    if (bs === 'long') { R(g, OUT, 8, 9, 5, 4); R(g, OUT, 9, 13, 3, 1); R(g, B, 9, 9, 3, 3); R(g, pal.i, 9, 9, 1, 2); R(g, BH, 11, 10, 1, 2); R(g, BH, 10, 12, 1, 1); }
    else { R(g, OUT, 6, 9, 7, 1); R(g, B, 8, 9, 4, 1); R(g, OUT, 8, 10, 4, 1); }
  }
}
