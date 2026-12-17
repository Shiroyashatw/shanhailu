'use strict';
/* V2-ZB 誰長什麼樣（SPEC-V2-LOOK 第 4 節）：lookOf(e) 取代直接讀 DEF[def].look。
 * 基本樣子（DEF 或存檔裡的）→ 依職業、性別、年紀、家境、所在地推出細節（種子＝人的代號＋接班人的 pid，不存檔）
 * → 有名有姓的人蓋上 LOOK_SIG → 當下的狀態層（季節、天氣、時辰、節日；屋裡不換）。
 * 記憶：固定部分以「基本樣子物件 → 人」記住（存檔換人、casino／賽事換樣子時基本樣子物件會換，自然重算）；
 * 狀態層每個固定樣子底下以一個整數鍵記住，同一個情況永遠回同一個物件（charSprite 以 JSON 當快取鍵，不新建就不重畫）。
 * 人形的敵人（FOE_SPR 裡是物件的）由 foeLook(mon) 蓋上 FOE_SIG，同樣記住。 */

const lwH = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
const lwR = (seed, k) => lwH(seed + '|' + k) / 4294967296;   // [0,1)
const lwPick = (a, seed, k) => a[Math.floor(lwR(seed, k) * a.length)];
const lwSp = (s) => s.split(' ').map(x => x === '-' ? '' : x);
const lwMix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
// 衣色鮮一點（過節）：離灰遠一點、亮一點
const lwVivid = (c) => { const x = rgb(c), m = (x[0] + x[1] + x[2]) / 3; return '#' + x.map(v => Math.max(0, Math.min(255, Math.round((m + (v - m) * 1.7) * 1.15))).toString(16).padStart(2, '0')).join(''); };
const lwHex = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);

/* ---------- 職業：看名字與職位（n＋role）認，認不出照 job ---------- */
const LW_OCC = [
  [/勒索/, 'bandit'], [/鴉衛|黑水|鬼市|九幽|牙郎|暗買/, 'shadow'], [/教徒|信徒|拜裂|鬼祟|淵門/, 'cult'],
  [/乞/, 'beggar'], [/難民|逃難|流民|逃進來|逃來|尋人|等粥|泡了水|窮人/, 'refugee'],
  [/和尚|僧/, 'monk'], [/巫|祝師|驅瘴|蠱|術士/, 'shaman'], [/撿骨|守墓|義莊|摸金|發丘/, 'bone'],
  [/廟祝|祠|看壇|香工|神龕/, 'priest'], [/說書/, 'story'], [/更夫|提燈/, 'watch'],
  [/大掌櫃|東家|老爺|三爺|莊頭|老饕/, 'rich'],
  [/主簿|里正|保正|驛丞|書辦|書吏|稅吏|巡檢|倉官|評審/, 'official'], [/書攤|先生/, 'scholar'],
  [/醫|郎中|大夫|藥師|懸壺|藥鋪/, 'doctor'], [/採藥|藥農|藥田|藥婆|老藥/, 'herb'],
  [/軍需|帳房|掌櫃|牙行領班|管事|收注|收鹽|收糧|收加徵|來算帳|秤手|開秤|二房東|老闆|攤主/, 'shop'],
  [/鏢|護衛/, 'escort'], [/打手|鬥士|拳/, 'boxer'], [/剿|官兵/, 'soldier'], [/頭目|當家/, 'chief'], [/嘍囉|匪|斷路幫|刀客|劫|追兵|勒索/, 'bandit'],
  [/差役|捕|官差|獄卒|牢頭|設卡/, 'constable'],
  [/百夫長|伍長|教頭|校尉|將軍$|軍官/, 'officer'],
  [/兵|卒|哨|衛|巡|同袍|列陣|斥候|鄉勇|壯丁|點卯|換防|調防|押軍/, 'soldier'],
  [/獵/, 'hunter'], [/洗衣/, 'wash'], [/漁|魚|船|渡口|篙|補網/, 'fish'], [/樵|賣柴/, 'wood'],
  [/挑|腳夫|拉板車|車夫|車把式|趕驢|扛|跑腿/, 'porter'],
  [/礦|窯|鹽工|鹽戶|看火|煤/, 'miner'], [/鐵匠|鐵鋪|軍械|爐頭|匠人|鍛/, 'smith'], [/廚|伙頭|伙房|餅|屠/, 'cook'],
  [/種田|農|秋收|種菜|菜|牛羊|羊圈|囤冬|割/, 'farm'],
  [/行商|貨郎|商隊|雜貨|布販|行腳|貨主|商|攤|販|賣/, 'peddler'],
  [/夥計|酒保|茶|客棧|客店|大娘|學徒/, 'server'],
  [/過路|趕路|外地|慕名|背著包袱|等筏子|過關/, 'travel']
];
const LW_JOBOCC = { soldier: 'soldier', trader: 'peddler', herb: 'herb', miner: 'miner', hunter: 'hunter', smith: 'smith', priest: 'priest', kid: 'kid' };
// 樣子表：h 男頭、hf 女頭、b 男身、bf 女身、hand、back、waist；work 戶外做粗活（雨天斗笠蓑衣）；dirty 臉上有灰的機會
const LW_JOB = {
  farm: { h: 'douli kerchief topknot band', hf: 'douli kerchief braid', b: 'short vest', bf: 'skirt dress', hand: 'hoe - basket', back: '- basket', work: 1 },
  fish: { h: 'douli topknot kerchief', hf: 'braid douli kerchief', b: 'vest short', bf: 'skirt', hand: 'rod - basket', back: '- basket', work: 1 },
  porter: { h: 'douli kerchief band', b: 'short vest bare', hand: '-', back: 'pole pack bundle', work: 1 },
  wood: { h: 'band douli kerchief', b: 'vest short', hand: 'axe -', back: 'bundle', work: 1 },
  herb: { h: 'douli kerchief topknot', hf: 'kerchief douli bun', b: 'short vest', bf: 'skirt dress', hand: 'hoe - basket', back: 'basket -', waist: '- gourd', work: 1 },
  hunter: { h: 'furcap band pony', hf: 'pony furcap', b: 'leather vest', bf: 'leather', hand: '- bow spear', back: 'bow - pack', waist: 'knife pouch' },
  miner: { h: 'kerchief band bald', hf: 'kerchief', b: 'short bare vest', bf: 'apron dress', hand: 'hammer -', back: '- basket', dirty: .7 },
  smith: { h: 'kerchief band short', hf: 'kerchief pony', b: 'apron bare', bf: 'apron', hand: 'hammer -', dirty: .5, stout: 1 },
  cook: { h: 'kerchief topknot', hf: 'kerchief bun', b: 'apron', bf: 'apron', hand: 'ladle -', stout: 1 },
  doctor: { h: 'topknot cap', hf: 'bun veil', b: 'gown', bf: 'gown dress', hand: '- book', back: 'box -', waist: 'gourd -' },
  shop: { h: 'cap topknot', hf: 'bun', b: 'gown', bf: 'gown dress', hand: 'abacus - fan', waist: 'keys pouch' },
  peddler: { h: 'douli cap topknot', hf: 'kerchief bun', b: 'short vest', bf: 'skirt', hand: '- pipe', back: 'pack pole basket', waist: 'pouch -' },
  official: { h: 'futou cap', hf: 'bun', b: 'gown silk', bf: 'gown', hand: 'book - fan', waist: 'token' },
  scholar: { h: 'topknot', hf: 'bun', b: 'gown', bf: 'gown', hand: 'book fan', back: '- qin box' },
  constable: { h: 'futou band', hf: 'pony', b: 'tunic short', bf: 'tunic', hand: 'club saber -', waist: 'token keys' },
  soldier: { h: 'helmet band', b: 'armor', hand: 'spear saber - sword', back: '- shield bow' },
  officer: { h: 'helmet', b: 'plate', hand: 'saber sword -', back: '- sword', plume: 1 },
  escort: { h: 'band pony', hf: 'pony', b: 'leather', hand: '- saber spear', back: 'sword - bow' },
  chief: { h: 'band helmet', b: 'cloak leather', hand: 'saber axe', back: '- sword', build: 'tall' },   // 匪的頭目：高、披風
  wash: { h: 'topknot kerchief', hf: 'kerchief braid bun', b: 'short', bf: 'dress skirt', hand: '- basket', back: 'basket -', work: 1 },
  bandit: { h: 'band hood wild', b: 'leather short vest', hand: 'saber axe club bow', mask: .4 },
  boxer: { h: 'band bald short', b: 'bare short vest', hand: '- club', stout: 1 },
  server: { h: 'topknot kerchief', hf: 'bun kerchief', b: 'short apron', bf: 'apron skirt', hand: '- ladle' },
  watch: { h: 'kerchief cap', b: 'short tunic', hand: '- club' },
  story: { h: 'cap topknot', b: 'gown', hand: 'fan' },
  priest: { h: 'cap bald topknot', hf: 'bun', b: 'robe gown', bf: 'robe', hand: 'broom staff -' },
  monk: { h: 'tonsure', b: 'kasaya', hand: 'staff bowl' },
  shaman: { h: 'nuo veil', hf: 'veil nuo', b: 'robe', bf: 'robe', hand: 'staff -' },
  beggar: { h: 'wild', hf: 'wild', b: 'rag', bf: 'rag', hand: 'bowl cane' },
  refugee: { h: 'wild kerchief short', hf: 'kerchief long', b: 'rag tunic', bf: 'dress rag', hand: '- cane', back: 'bundle pack -' },
  shadow: { h: 'veil hood band', hf: 'veil hood', b: 'cloak', bf: 'cloak', hand: '- lantern', waist: 'pouch knife' },
  cult: { h: 'hood', hf: 'hood', b: 'robe cloak', bf: 'robe', hand: '- staff' },
  bone: { h: 'hood douli', b: 'robe cloak', back: 'basket box', hand: 'staff -' },
  rich: { h: 'crown cap', hf: 'bun', b: 'silk', bf: 'silk', hand: 'fan -', waist: 'pouch', rich: 1 },
  travel: { h: 'douli topknot hood', hf: 'pony bun', b: 'cloak short', bf: 'cloak', hand: 'staff -', back: 'pack' },
  folk: { h: 'topknot short kerchief hat douli', hf: 'bun long braid kerchief', b: 'tunic short gown vest', bf: 'dress skirt apron', hand: '- - pipe fan basket', back: '- - basket pack' },
  kid: { h: 'twin short topknot', hf: 'twin braid', b: 'kid', bf: 'kid', back: '- - basket' }
};
for (const k in LW_JOB) { const T = LW_JOB[k]; for (const f of ['h', 'hf', 'b', 'bf', 'hand', 'back', 'waist']) T[f] = lwSp(T[f] || '-'); if (T.hf.length === 1 && !T.hf[0]) T.hf = T.h; if (T.bf.length === 1 && !T.bf[0]) T.bf = T.b; }
const LW_WORK = new Set(['farm', 'fish', 'porter', 'wood', 'herb']);
const LW_ARMED = new Set(['soldier', 'officer', 'constable', 'bandit', 'escort', 'chief']);
const LW_NOFEST = new Set(['soldier', 'officer', 'shadow', 'cult', 'beggar', 'refugee', 'bandit', 'chief', 'bone', 'monk']);

/* ---------- 地方色：布料主色、褲、頭巾帽色，額外常見的頭與身體 ---------- */
const LW_REG = {
  huiyao: { c: '#6e5236 #5a5048 #4a4440 #8a4a32 #7a6a52 #5e5a56', p: '#3a3430 #2e2a2c #4a3e34', y: '#5a5048 #8a4a32 #6e6250 #3e3a3a', h: 'kerchief', dirty: .3 },
  cun: { c: '#6a8a4a #d8d0b4 #8a9a5a #b8b090 #5d7a3a #c8c0a0', p: '#4a4a3a #6a6250 #3e4a34', y: '#d8d0b4 #6a8a4a #b8a878', h: 'douli' },
  guandao: { c: '#4a4a50 #5a4a42 #3e3a3a #6a5a4a #7a3a2e #565048', p: '#2e2a2c #3a3430', y: '#3e3a3a #7a3a2e #5a4a42' },
  front: { c: '#4a4a50 #5a4a42 #3e3a3a #6a5a4a #7a3a2e', p: '#2e2a2c #3a3430', y: '#3e3a3a #7a3a2e' },
  zhenxi: { c: '#d8dce0 #4a7a8a #3a6a7a #b8c4c8 #5a8a9a #e8e6de', p: '#3a4a52 #2e3a44 #5a6a72', y: '#e8e6de #3a6a7a #4a7a8a', neat: 1 },
  xibei: { c: '#b89868 #9a6a42 #c8a878 #8a5a3a #a8784a', p: '#5a4a3a #4a3a2e', y: '#e6dcc4 #b89868 #8a5a3a', h: 'turban furcap', b: 'furcoat' },
  xikou: { c: '#b89868 #9a6a42 #c8a878 #8a5a3a #a8784a', p: '#5a4a3a #4a3a2e', y: '#e6dcc4 #b89868 #8a5a3a', h: 'turban furcap', b: 'furcoat' },
  nanhuang: { c: '#2e4a7a #8a3a2a #3a5a8a #a8482a #24406a', p: '#8a3a2a #2e4a7a #5a2a22', y: '#2e4a7a #8a3a2a', h: 'braid', paint: '#c8402a #3a5a9a #e0b040', ear: .6 },
  zhangze: { c: '#5a6a3a #6a6a5a #4a5a3a #7a7a62 #4e5a46', p: '#3a3a30 #4a4a3a', y: '#6a7a4a #5a5a48 #8a8a6a', h: 'veil', b: 'suoyi' },
  fuzhao: { c: '#5a6a3a #6a6a5a #4a5a3a #7a7a62', p: '#3a3a30 #4a4a3a', y: '#6a7a4a #5a5a48', b: 'suoyi' },
  // 世界拓展的各區（東山在 map_miaoqun.js）：北山皮毛的褐與灰白、青丘紅葉的朱與金、崑崙丘拼湊的舊軍色、黑水渡濕冷的青黑
  danhu: { c: '#8a7a66 #6a5a4a #a89a84 #5a4a3e #c8bca4 #74685a', p: '#4a3e34 #3a3430 #5a4e42', y: '#e6dcc4 #8a7a66 #5a4a3e', h: 'furcap', b: 'furcoat' },
  qingqiu: { c: '#b8452e #d8a24a #8a3a2a #e0c89a #a85a3a #c87a3a', p: '#4a3430 #5a3a2e #3e3230', y: '#e0c89a #b8452e #d8a24a', h: 'bun' },
  kunlun: { c: '#6a5a4a #4a5a6a #7a4a3a #5a5a52 #8a7a5a #3e4a44', p: '#3a3430 #2e2a2c', y: '#c8c0b0 #7a3a2e #4a5a6a', h: 'band', dirty: .4 },
  heishui: { c: '#3a4a52 #2e3a44 #4a5a5a #5a4a3a #24303a #46544a', p: '#2e2a2c #3a3a34', y: '#3a4a52 #6a6a5a #8a8a70', h: 'douli', b: 'suoyi' }
};
// 勢力色（看名字與職位）：蓋過地方色
const LW_FAC = [
  [/黑水|鬼市/, { c: '#2a2733 #3a2a4a #2e2a36', y: '#3a2a4a #1e1a26', t: '#1e1a26' }], [/九幽|牙行/, { c: '#3a2a4a #4a2a3a #2a1e2e', y: '#5a3a6a', t: '#8a6aa0' }],
  [/懸壺/, { c: '#e8e2d0 #d8dccc', y: '#6a8a4a', t: '#6a8a4a' }], [/天星/, { c: '#2f4a7a #3a5a8a #24406a', y: '#2f4a7a', t: '#d9b45a' }],
  [/山獵盟/, { c: '#6a5434 #3a5a3a #4a4a2a', y: '#3a5a3a #6a5434', t: '#3a4a2a' }], [/窯幫/, { c: '#2e2a2c #8a3a2a #3a3434', y: '#8a3a2a', t: '#8a3a2a' }],
  [/合獸門/, { c: '#8a6a3a #6a4a2a #a07a4a', y: '#6a4a2a', t: '#c8a868' }]
];
for (const k in LW_REG) { const g = LW_REG[k]; for (const f of ['c', 'p', 'y', 'paint']) if (g[f]) g[f] = g[f].split(' '); g.h = g.h ? g.h.split(' ') : []; g.b = g.b ? g.b.split(' ') : []; }
for (const [, f] of LW_FAC) for (const k of ['c', 'y']) f[k] = f[k].split(' ');
const LW_SKIP = /^(sk_bag|sk_cart|ro_cart|px_cart|hs_dk)/;   // 不是人（麻布袋、板車、騾車、驢）：別處另畫
const LW_HAIRHEAD = new Set(['short', 'long', 'bald', 'beard', 'topknot', 'pony', 'braid', 'bun', 'twin', 'kerchief', 'band', 'wild', 'tonsure']);

const lwText = (d) => (d.n || '') + '|' + (d.role || '');
function lwOcc(d) {
  if (d.job === 'kid' || (d.look && d.look.kid)) return 'kid';
  const t = lwText(d); for (const [re, k] of LW_OCC) if (re.test(t)) return k;
  return LW_JOBOCC[d.job] || 'folk';
}
function lwRegion(d) {
  const m = d.map || (/^zz_/.test(d.id) ? 'zhangze' : /^fz_/.test(d.id) ? 'fuzhao' : d.id === 'np_bone' ? 'nanhuang' : 'wild');
  if (m !== 'wild') return LW_REG[m] ? m : 'guandao';
  const p = d.pos || [0, 0]; return p[0] >= TOWN[0] && p[0] <= TOWN[2] && p[1] >= TOWN[1] && p[1] <= TOWN[3] ? 'huiyao' : 'cun';
}
// 同一張圖、同一種職業：照代號排好給序號，序號換成「頭×持物×背×身形」的一種組合，兩個人一定有一樣不同（開局就有的人；之後才加進 DEF 的照雜湊）
const LW_IDS = Object.keys(DEF).sort(); let LW_GRP = null; const LW_MEM = {};
function lwIdx(d) {
  // 排在這支之後才登記的人（世界拓展各區）接在後面排序號，不然只能照雜湊、同圖會撞樣子
  if (!LW_GRP) { LW_GRP = {}; const old = new Set(LW_IDS); for (const id of LW_IDS.concat(Object.keys(DEF).filter(id => !old.has(id)).sort())) { const x = DEF[id]; if (!x || !x.look || x.look.spr || x.look.mist || x.look.zz || x.look.fd || x.look.head === 'skull' || LW_SKIP.test(id) || LOOK_SIG[id]) continue; const g = lwRegion(x) + ':' + lwOcc(x), L = LW_MEM[g] || (LW_MEM[g] = []); LW_GRP[id] = { g, i: L.length }; L.push(id); } }
  return LW_GRP[d.id] ? LW_GRP[d.id].i : lwH(d.id) % 997;
}
const lwSil = (f) => [f.head, f.build || '', f.hand || '', f.back || ''].join('/');
const LW_BUILD = ['', 'thin', 'stout', 'tall'];
// 序號 → 每一維選哪個：乘上一個跟總數互質的數打散（相鄰序號不會只差身形）
function lwCombo(i, dims, salt) {
  const tot = dims.reduce((a, d) => a * d.length, 1); let m = [7, 11, 13, 17, 19, 23, 29].find(p => tot % p) || 1;
  let v = (i * m + salt) % tot; return dims.map(d => { const r = d[v % d.length]; v = Math.floor(v / d.length); return r; });
}

/* ---------- 年紀、性別、家境 ---------- */
function lwSeat(d) { return typeof S !== 'undefined' && S && S.npc && S.npc.seats && S.npc.seats[d.id]; }
function lwFem(d, L, st) {
  if (st && st.p && st.p.sex) return st.p.sex === 'f';
  if (L.kid) return /bun|braid|long|twin/.test(L.head || '') || /女|姑娘|丫/.test(lwText(d));
  return L.body === 'dress' || L.body === 'skirt' || /^(bun|long|braid)$/.test(L.head) || /婦|娘|婆|嫗|姑|女|嫂|媳|妹|姐|奶/.test(lwText(d));
}
function lwAge(d, L, st, seed) {
  if (L.kid) return 10;
  if (st && st.p && st.p.born && typeof ageOf === 'function') return ageOf(st.p);
  const t = lwText(d), h = lwHex(L.hair) ? rgb(L.hair) : [60, 40, 30], gray = (h[0] + h[1] + h[2]) / 3 > 120 && Math.max(...h) - Math.min(...h) < 40;
  const r = lwR(seed, 'age');
  if (/老|婆|嫗|伯|翁|爺爺|奶/.test(t)) return 62 + Math.floor(r * 16);
  if (gray) return 52 + Math.floor(r * 18);
  if (/小|少|年輕|新兵|學徒|女兒|姑娘|丫|跑腿|傳令/.test(t)) return 16 + Math.floor(r * 8);
  return 20 + Math.floor(r * 34);
}

/* ---------- 推導：基本樣子＋職業、性別、年紀、家境、地方 ---------- */
function lwDerive(d, L, st, bump) {
  const seed = d.id + '#' + (d.pid || 0), occ = lwOcc(d), T = LW_JOB[occ], reg = LW_REG[lwRegion(d)], t = lwText(d);
  const fem = lwFem(d, L, st), age = lwAge(d, L, st, seed), kid = !!L.kid, old = age >= 50, frail = age >= 65;
  const fac = (LW_FAC.find(([re]) => re.test(t)) || [])[1];
  const poor = /^(beggar|refugee|miner|porter|wood)$/.test(occ) || /窮|難|乞|流/.test(t), rich = !!T.rich || (st && SEAT[d.id] && SEAT[d.id].tier === 'head');
  const o = Object.assign({}, L);
  // 輪廓：頭、持物、背、身形
  let heads = fem ? T.hf : T.h; const bodies = fem ? T.bf : T.b;
  if (reg.h.length && /^(folk|peddler|travel|farm|fish|herb|hunter|server|porter)$/.test(occ) && !kid) heads = heads.concat(reg.h.filter(h => fem ? h !== 'douli' || occ !== 'folk' : true));
  if (occ === 'soldier' && L.head !== 'helmet') heads = ['band', 'topknot'];   // 原本沒戴盔的兵（便服、傷兵）
  const builds = kid ? [''] : LW_BUILD;
  const i = lwIdx(d) + (d.pid || 0) * 5 + (bump || 0) * 7919, salt = lwH(lwRegion(d) + occ) % 97;
  let [head, hand, back, build] = lwCombo(i, [heads, T.hand, T.back, builds], salt);
  o.head = head;
  o.body = kid ? 'kid' : lwPick(bodies.concat(reg.b.length && !LW_ARMED.has(occ) && lwR(seed, 'rb') < .25 ? reg.b : []), seed, 'b');
  if (o.body === 'bare' && fem) o.body = bodies.find(b => b !== 'bare') || 'short';
  if ((occ === 'soldier' || occ === 'officer') && L.body !== 'armor') o.body = lwPick(['short', 'leather'], seed, 'sb');   // 沒披甲的兵（便服、傷兵、鄉勇）
  if (hand) o.hand = hand; else delete o.hand;
  if (back && !(back === 'pole' && hand)) o.back = back; else delete o.back;
  if (build) o.build = build; else delete o.build;
  if (T.stout && !kid && lwR(seed, 'st') < .5) o.build = 'stout';
  if (T.build) o.build = T.build;
  const waist = lwPick(T.waist, seed, 'w'); if (waist && !kid) o.waist = waist;
  // 年紀
  if (old) { o.hair = lwMix(lwHex(L.hair) ? L.hair : '#3a2a22', '#d8d4cc', Math.min(1, (age - 45) / 25)); o.wrinkle = 1; }
  if (frail && lwR(seed, 'stoop') < .5) { o.build = 'stoop'; if (!o.hand || o.hand === 'basket') o.hand = 'cane'; }
  if (!fem && !kid && age >= 25) { const bs = L.head === 'beard' ? (old ? 'long' : 'full') : lwPick(old ? ['long', 'full', 'goatee', 'mustache', ''] : ['', '', 'stubble', 'mustache', 'goatee', 'full'], seed, 'bd'); if (bs) o.beardStyle = bs; }
  // 臉上的小地方
  if (!kid) {
    if (LW_ARMED.has(occ) || occ === 'boxer' || occ === 'hunter') { if (lwR(seed, 'sc') < .3) o.scar = 1; if (lwR(seed, 'br') < .4) o.brow = 'thick'; }
    else if (lwR(seed, 'br') < .15) o.brow = fem ? 'thin' : 'thick';
    if (lwR(seed, 'mo') < .1) o.mole = 1;
    if (lwR(seed, 'ey') < .12) o.eye = 'narrow';
    if ((T.dirty || 0) + (reg.dirty || 0) > lwR(seed, 'di') && /^(miner|smith|porter|folk|wood)$/.test(occ) && (!fem || occ === 'miner')) o.dirty = 1;   // 女子臉上的灰縮小了像鬍子
    if (T.mask && lwR(seed, 'mk') < T.mask) o.mask = 1;
    if (T.plume) o.plume = 1;
  }
  // 名字裡寫明的樣子
  if (/拄棍|拄杖|瘸/.test(t)) o.hand = 'cane';
  if (/駝背/.test(t)) o.build = 'stoop'; else if (/瘦高/.test(t)) o.build = 'tall'; else if (/瘦/.test(t)) o.build = 'thin'; else if (/胖/.test(t)) o.build = 'stout';
  if (/獨眼/.test(t)) o.patch = 1;
  if (/斗笠/.test(t)) o.head = 'douli';
  if (/抱孩子|抱著/.test(t)) { delete o.hand; delete o.back; }
  // 顏色：兵照原本（各營的旗色）；其餘換成地方或勢力的色系
  const pal = fac || reg;
  if (!LW_ARMED.has(occ) || occ === 'bandit' || occ === 'chief') {
    o.cloth = lwPick(pal.c, seed, 'c');
    o.pants = lwPick(reg.p, seed, 'p');
  }
  const hatc = lwPick((fac || reg).y, seed, 'y');
  if (/^(kerchief|band|veil|turban|furcap|cap)$/.test(o.head)) o.hat = hatc; else if (o.head !== 'douli') delete o.hat;
  if (/^(vest|cloak)$/.test(o.body)) o.trim = (fac && fac.t) || lwMix(hatc, '#2a2233', .35);
  else if (fac && fac.t) o.trim = fac.t;
  if (o.body === 'kasaya') o.trim = '#b84a2e';
  if (poor) { o.cloth = lwMix(shade(o.cloth, .86), '#6a6460', .3); if (o.pants) o.pants = shade(o.pants, .9); }
  if (rich && !kid) { o.sash = o.sash || (fac && fac.t) || '#d9b45a'; if (fem) { o.hairpin = '#e0b040'; o.earring = 1; } if (o.body === 'gown' && lwR(seed, 'silk') < .5) o.body = 'silk'; }
  if (reg.neat && !poor && !kid && !o.sash && lwR(seed, 'sa') < .4) o.sash = lwMix(o.cloth, '#2a2233', .5);
  if (reg.paint && !kid && lwR(seed, 'pa') < .7) o.paint = lwPick(reg.paint, seed, 'pa');
  if (reg.ear && !kid && lwR(seed, 'er') < reg.ear) o.earring = 1;
  if (fem && !kid && !o.hairpin && lwR(seed, 'hp') < .2) o.hairpin = lwPick(['#c2402e', '#e0b040', '#7a9ab0'], seed, 'hpc');
  if (kid) o.cloth = lwPick(['#c85a4a', '#d8a040', '#5a8aa8', '#7aa05a', lwVivid(o.cloth || '#888888')], seed, 'kc');
  return o;
}

/* ---------- 有名有姓的人：手寫的招牌樣子（遮掉名牌也認得出） ---------- */
const LOOK_SIG = {
  // 灰窯鎮
  np_qian: { head: 'cap', hat: '#2a2f4a', hair: '#2e2a38', skin: 0, body: 'silk', cloth: '#2f4a7a', trim: '#d9b45a', sash: '#d9b45a', build: 'stout', hand: 'abacus', waist: 'pouch', beardStyle: 'mustache', eye: 'narrow' },   // 天星那個胖子，帳差三文
  np_liu: { head: 'bun', hair: '#1e1a1e', skin: 0, body: 'skirt', cloth: '#8a3a34', pants: '#3a2a30', trim: '#e0b040', hairpin: '#e0b040', earring: 1, hand: 'pipe', mole: 1, brow: 'thin' },   // 嘴利的老闆娘，叼長菸桿
  np_baizhu: { head: 'topknot', hair: '#e0dcd4', skin: 3, body: 'gown', cloth: '#5d7a3a', trim: '#3f5a2a', beardStyle: 'long', wrinkle: 1, back: 'box', waist: 'gourd', build: 'thin' },   // 嘮叨的老藥師
  np_shigan: { head: 'band', hat: '#3a3430', hair: '#2e2a28', skin: 2, body: 'bare', pants: '#3a3430', sash: '#4a3a32', build: 'stout', hand: 'hammer', beardStyle: 'full', brow: 'thick', dirty: 1 },   // 話少的鐵匠
  np_zhou: { head: 'futou', hair: '#9a948a', skin: 1, body: 'silk', cloth: '#3d4a6a', trim: '#d9b45a', sash: '#2a2733', eye: 'narrow', beardStyle: 'goatee', wrinkle: 1, waist: 'token', hand: 'book' },   // 抄告示抄到眼睛睜不開
  np_yabo: { head: 'bald', hair: '#888888', skin: 3, body: 'robe', cloth: '#6b5a4a', trim: '#8a7a5a', hand: 'broom', build: 'stoop', wrinkle: 1, beardStyle: 'stubble' },   // 啞巴廟祝，天天掃
  np_pijiang: { head: 'furcap', hat: '#6b4424', hair: '#5b4636', skin: 1, body: 'vest', cloth: '#7a5a3a', trim: '#5a3a22', pants: '#3a3028', back: 'pack', waist: 'knife', beardStyle: 'stubble' },   // 上山看繩套、扛皮
  np_miner: { head: 'kerchief', hat: '#5a5450', hair: '#aaaaaa', skin: 2, body: 'short', cloth: '#5a5560', pants: '#3a3540', build: 'stoop', hand: 'pipe', wrinkle: 1, dirty: 1, beardStyle: 'stubble', eye: 'narrow' },   // 咳嗽的老礦工
  np_keeper: { head: 'hood', hair: '#555555', skin: 3, body: 'cloak', cloth: '#3a3a48', trim: '#2e2e3a', hand: 'lantern', build: 'thin', eye: 'narrow' },   // 義莊，白天也提燈
  np_bone: { head: 'hood', hair: '#8a847a', skin: 1, body: 'cloak', cloth: '#6e5a44', trim: '#4a3a2a', back: 'basket', hand: 'staff', paint: '#c8402a', earring: 1, build: 'thin', eye: 'narrow', wrinkle: 1 },   // 南荒數骨頭的
  // 渡陰關
  np_zhang: { head: 'kerchief', hat: '#8a7a5a', hair: '#9a948a', skin: 1, body: 'apron', cloth: '#6a5a44', build: 'stoop', hand: 'ladle', wrinkle: 1, beardStyle: 'goatee' },   // 駝背的茶攤
  np_ma: { head: 'douli', hat: '#a8955c', hair: '#3a3028', skin: 2, body: 'short', cloth: '#2f4a7a', pants: '#3a3540', back: 'pole', beardStyle: 'mustache', eye: 'narrow', build: 'thin' },   // 天星行商，鞋太乾淨
  np_jia: { head: 'cap', hat: '#2a2f4a', hair: '#4a4038', skin: 0, body: 'silk', cloth: '#2f4a7a', trim: '#d9b45a', sash: '#d9b45a', beardStyle: 'long', hand: 'book', waist: 'keys', build: 'tall' },   // 關市大掌櫃，一文不二
  np_ge: { head: 'bald', hair: '#888888', skin: 2, body: 'apron', cloth: '#7a5a3a', patch: 1, build: 'stout', hand: 'ladle', beardStyle: 'full', scar: 1 },   // 獨眼的老伙夫
  np_kushen: { head: 'topknot', hair: '#555555', skin: 3, body: 'gown', cloth: '#5d6a3a', trim: '#3f4a2a', hand: 'book', back: 'box', build: 'thin', eye: 'narrow', beardStyle: 'stubble' },   // 邊看病邊記
  np_ding: { head: 'helmet', hair: '#bbbbbb', skin: 1, body: 'armor', cloth: '#4a4a3a', hand: 'spear', beardStyle: 'long', wrinkle: 1, brow: 'thick', build: 'thin' },   // 守門三十年
  np_yan: { head: 'pony', hat: '#8a2a20', hair: '#2a2420', skin: 2, body: 'apron', cloth: '#4a3a32', hand: 'hammer', brow: 'thick', build: 'tall', dirty: 1 },   // 女軍械匠
  np_han: { head: 'helmet', plume: 1, hair: '#333333', skin: 0, body: 'plate', cloth: '#8a3a2a', hand: 'flag', back: 'sword', beardStyle: 'goatee', brow: 'thick', build: 'tall' },   // 募兵處，站直
  np_refugee: { head: 'kerchief', hat: '#6a5a4a', hair: '#4a4038', skin: 1, body: 'rag', cloth: '#5a4a3a', pants: '#4a4038', back: 'bundle', build: 'thin' },   // 找丈夫的難民婦人
  np_recruit: { head: 'helmet', hair: '#3a3028', skin: 1, body: 'armor', cloth: '#7a3a2a', hand: 'spear', build: 'thin', eye: 'wide' },   // 嘴硬的新兵
  np_huo: { head: 'band', hat: '#8a2a20', hair: '#2a2420', skin: 0, body: 'leather', cloth: '#7a3a2a', hand: 'saber', back: 'spear', beardStyle: 'full', scar: 1, brow: 'thick', build: 'stout' },   // 教頭
  np_suanpan: { head: 'cap', hat: '#4a3322', hair: '#3a3028', skin: 1, body: 'gown', cloth: '#5a3a2a', trim: '#a8482a', hand: 'abacus', waist: 'keys', build: 'thin', eye: 'narrow', beardStyle: 'mustache' },   // 軍需官，一粒米都不借
  np_wen: { head: 'bun', hair: '#4a4038', skin: 0, body: 'gown', cloth: '#d8ccb0', trim: '#a8482a', sash: '#a8482a', back: 'box', waist: 'gourd', hairpin: '#a8482a' },   // 醫官，先看指甲
  np_xiaoman: { head: 'topknot', hair: '#222222', skin: 1, body: 'short', cloth: '#a8482a', pants: '#3a3540', back: 'pack', build: 'thin', sash: '#d9b45a', waist: 'token' },   // 傳令兵
  np_wounded: { head: 'wild', hair: '#3a3028', skin: 3, body: 'short', cloth: '#d8ccb0', pants: '#4a4438', hand: 'cane', blood: 1 },   // 別碰我的腿
  xa_laoquan: { head: 'bald', hair: '#8a847a', skin: 2, body: 'bare', pants: '#3a3430', sash: '#a8482a', build: 'stout', beardStyle: 'stubble', scar: 1, wrinkle: 1, brow: 'thick' },   // 鬥坑十九年的老拳師
  xa_daoke: { head: 'topknot', hair: '#2a2420', skin: 1, body: 'cloak', cloth: '#3a3a44', trim: '#2a2a30', pants: '#2a2a30', hand: 'saber', eye: 'narrow', build: 'tall' },   // 不掛旗的刀客
  qq_tou: { head: 'band', hat: '#3a3430', hair: '#2a2622', skin: 1, patch: 1, body: 'cloak', cloth: '#5a3a2a', trim: '#3a2a22', pants: '#3a3430', hand: 'saber', build: 'tall', beardStyle: 'full' },   // 獨眼刁
  qq_l1: { head: 'band', hat: '#4a4038', hair: '#2a2622', skin: 1, body: 'leather', cloth: '#4a4038', pants: '#3a3430', hand: 'axe', mole: 1, beardStyle: 'stubble' },
  qq_l2: { head: 'wild', hair: '#3a3028', skin: 2, body: 'short', cloth: '#5a4a3a', pants: '#3a3430', hand: 'club', build: 'thin' },
  qq_l3: { head: 'band', hat: '#2a2622', hair: '#1e1a1e', skin: 2, body: 'vest', cloth: '#4a4038', trim: '#2a2622', pants: '#3a3430', hand: 'saber', build: 'stout', beardStyle: 'full' },
  qq_l4: { head: 'hood', hair: '#2a2622', skin: 1, body: 'short', cloth: '#4a4038', pants: '#3a3430', hand: 'bow', waist: 'knife', build: 'thin', eye: 'narrow', mask: 1 },
  gs_ya: { head: 'veil', hat: '#3a2a4a', hair: '#1e1a22', skin: 3, body: 'cloak', cloth: '#2a2733', trim: '#1e1a26', pants: '#1e1a22', hand: 'lantern', eye: 'narrow', waist: 'pouch' },   // 鬼市牙郎
  yh_ban: { head: 'cap', hat: '#3a2a4a', hair: '#2a2420', skin: 0, body: 'silk', cloth: '#3a2a4a', trim: '#8a6aa0', sash: '#8a6aa0', hand: 'fan', beardStyle: 'mustache', build: 'stout', eye: 'narrow', waist: 'keys' },   // 牙行領班
  // 魚會、賽事
  yu_host: { head: 'douli', hat: '#c8a868', hair: '#6a6258', skin: 2, body: 'vest', cloth: '#3a5a7a', trim: '#2a3a4a', pants: '#2a2622', hand: 'book', waist: 'pouch', beardStyle: 'full', build: 'stout' },   // 周秤頭：報名、過秤
  yu_f0: { head: 'douli', hair: '#c8c4bc', skin: 2, body: 'vest', cloth: '#d8d0b8', trim: '#3a5a7a', pants: '#3a4a5a', hand: 'rod', beardStyle: 'long', wrinkle: 1, build: 'thin' },   // 江老七，四十年
  yu_f1: { head: 'cap', hat: '#6a4a2a', hair: '#3a3028', skin: 1, body: 'short', cloth: '#8a6a3a', pants: '#3a3430', hand: 'rod', back: 'basket', build: 'stout', beardStyle: 'mustache', brow: 'thick' },   // 錢三擔，愛吹牛
  yu_f2: { head: 'braid', hat: '#c2402e', hair: '#2a2018', skin: 0, body: 'skirt', cloth: '#6a8aa0', pants: '#3a5a6a', hand: 'rod' },   // 阿蘆，手很穩
  yu_f3: { head: 'wild', hair: '#3a3028', skin: 2, body: 'short', cloth: '#6a5a44', pants: '#3a3430', hand: 'rod', waist: 'gourd', blush: 1, beardStyle: 'stubble' },   // 賴葫蘆，喝一口魚就來
  m2_sl0: { head: 'band', hat: '#8a3a2a', hair: '#2a2420', skin: 1, body: 'leather', cloth: '#7a3a2a', hand: 'bow', back: 'bow', eye: 'narrow', build: 'tall' },   // 破曉的神射手
  m2_sl1: { head: 'furcap', hat: '#6a4a2a', hair: '#4a3a2a', skin: 3, body: 'vest', cloth: '#6a4a2a', trim: '#3a2a1a', hand: 'bow', build: 'stout', beardStyle: 'full', brow: 'thick' },   // 莽三，愛現
  m2_sl2: { head: 'helmet', hair: '#3a3028', skin: 0, body: 'armor', cloth: '#7a3a2a', hand: 'bow', eye: 'wide', build: 'thin' },   // 小石頭，手抖
  m2_sl3: { head: 'pony', hat: '#c2402e', hair: '#1e1a1e', skin: 1, body: 'leather', cloth: '#4a5a6a', pants: '#2a2a34', hand: 'bow', back: 'sword', earring: 1 },   // 走鏢的女弓手
  m2_sch: { head: 'futou', hair: '#8a847a', skin: 2, body: 'gown', cloth: '#5a4a3a', hand: 'book', waist: 'token', beardStyle: 'goatee', wrinkle: 1, build: 'stout' },   // 胡保正
  m2_sc0: { head: 'kerchief', hat: '#f1ead8', hair: '#2a2420', skin: 1, body: 'apron', cloth: '#7a6a5a', hand: 'ladle', build: 'stout', beardStyle: 'mustache' },   // 韓大勺
  m2_sc1: { head: 'braid', hat: '#7a9ab0', hair: '#2a2018', skin: 1, body: 'skirt', cloth: '#6a8a7a', pants: '#3a4a5a', hand: 'basket' },   // 阿蓮，漁家媳婦
  m2_sc2: { head: 'band', hat: '#6a5a44', hair: '#4a4038', skin: 2, body: 'apron', cloth: '#6a5a44', hand: 'cane', beardStyle: 'full', build: 'stout', scar: 1 },   // 廖瘸子
  m2_sc3: { head: 'bun', hair: '#2a2420', skin: 0, body: 'apron', cloth: '#a8683f', hairpin: '#c2402e', hand: 'fan' },   // 秦嫂，茶棚
  m2_j_du: { head: 'futou', hair: '#2a2420', skin: 0, body: 'silk', cloth: '#3a5a8a', trim: '#e0b040', sash: '#2a2630', hand: 'book', beardStyle: 'long', build: 'thin', waist: 'token' },   // 杜主簿，照規矩
  m2_j_qian: { head: 'crown', hair: '#2a2420', skin: 3, body: 'silk', cloth: '#8a2a3a', trim: '#e0b040', sash: '#e0b040', build: 'stout', hand: 'fan', beardStyle: 'goatee', waist: 'pouch' },   // 錢三爺，老饕
  m2_j_niu: { head: 'futou', hair: '#2a2420', skin: 2, body: 'short', cloth: '#3a3a4a', pants: '#2a2a34', hand: 'club', waist: 'token', build: 'stout', brow: 'thick' },   // 牛大，差役
  m2_j_zhou: { head: 'douli', hair: '#a8a49c', skin: 2, body: 'short', cloth: '#8a7a5a', pants: '#4a4438', back: 'pole', wrinkle: 1, build: 'thin', beardStyle: 'stubble' },   // 老周，挑夫
  // 西口溪口村
  xk_chief: { head: 'furcap', hat: '#6a4a2e', hair: '#c8c4b8', skin: 1, body: 'furcoat', cloth: '#5a4a6a', pants: '#3a3540', hand: 'pipe', beardStyle: 'long', wrinkle: 1 },   // 溫守田
  xk_innwife: { head: 'kerchief', hat: '#c8a878', hair: '#2a2018', skin: 1, body: 'apron', cloth: '#a8784a', earring: 1, hand: 'ladle', build: 'stout' },   // 段桂香，炕是熱的
  xk_herbwoman: { head: 'bun', hair: '#d8d4cc', skin: 2, body: 'dress', cloth: '#5a6a4a', build: 'stoop', hand: 'cane', back: 'basket', wrinkle: 1, mole: 1 },   // 簡秋芝，藥婆
  xk_peddler: { head: 'turban', hat: '#e6dcc4', hair: '#2a2420', skin: 2, body: 'short', cloth: '#a8784a', pants: '#5a4a3a', back: 'pack', hand: 'pipe', beardStyle: 'mustache', earring: 1 },   // 尤三順
  xk_hunter: { head: 'furcap', hat: '#5a3a22', hair: '#2a2420', skin: 3, body: 'leather', cloth: '#6a5238', pants: '#4a3a2a', back: 'bow', hand: 'spear', beardStyle: 'stubble', brow: 'thick' },   // 紀巖
  // 灰窯原、瘴澤、腐骨沼
  ks_cipo: { head: 'bun', hair: '#c8c4bc', skin: 1, body: 'robe', cloth: '#7a3a2e', trim: '#d9b45a', hand: 'broom', wrinkle: 1, hairpin: '#d9b45a' },   // 祠婆
  ks_laonong: { head: 'douli', hair: '#c8c4bc', skin: 2, body: 'short', cloth: '#7a8a5a', pants: '#4a4438', hand: 'hoe', back: 'basket', beardStyle: 'long', wrinkle: 1, build: 'stoop' },   // 老藥農
  zz_chief: { head: 'kerchief', hat: '#5a6a3a', hair: '#8a847a', skin: 2, body: 'robe', cloth: '#6a5a44', trim: '#5a6a3a', pants: '#3a3630', beardStyle: 'long', wrinkle: 1, hand: 'staff' },   // 瘴口村村長
  zz_aiwife: { head: 'veil', hat: '#6a7a4a', hair: '#a8a296', skin: 1, body: 'dress', cloth: '#5a6a4a', back: 'bundle', wrinkle: 1, build: 'stoop' },   // 掛艾的老婦
  fz_keeper: { head: 'band', hat: '#4a5a3a', hair: '#2a2622', skin: 2, body: 'vest', cloth: '#5a6a4a', trim: '#3a4a2a', pants: '#3a3a30', hand: 'spear', beardStyle: 'full', build: 'stout' },   // 沼民寨主
  fz_mojin: { head: 'kerchief', hat: '#2a2622', hair: '#2a2622', skin: 1, body: 'short', cloth: '#4a4038', pants: '#2e2a2c', hand: 'hoe', back: 'pack', eye: 'narrow', waist: 'pouch', build: 'thin', dirty: 1 },   // 摸金頭
  wj_lost: { head: 'wild', hair: '#3a3028', skin: 1, body: 'short', cloth: '#5a6a4a', pants: '#3a3a30', dirty: 1, build: 'thin' }   // 阿水，剛從泥裡拉出來
};
const LW_ORIG = {}; for (const id in LOOK_SIG) if (DEF[id]) LW_ORIG[id] = DEF[id].look;   // 開局那一位的基本樣子：接班的人另有樣子，不套招牌

/* ---------- 當下的狀態層 ---------- */
let LW_ENVT = -1, LW_ENVM = '', LW_ENV = 0;
// 全域：1 冬、2 雨、4 雪、8 夜、16 節日（每分鐘、換圖時重算一次）
function lwEnv() {
  if (S.t === LW_ENVT && mapId() === LW_ENVM) return LW_ENV;
  LW_ENVT = S.t; LW_ENVM = mapId();
  const out = outdoors(), wx = out ? wxNow() : 'clear';
  LW_ENV = (SHL_TIME.seasonOf(S.t) === 3 ? 1 : 0) | (wx === 'rain' || wx === 'downpour' ? 2 : 0) | (wx === 'snow' || wx === 'blizzard' ? 4 : 0) | (isNight() ? 8 : 0) | (typeof festOf === 'function' && festOf(S.t) ? 16 : 0);
  return LW_ENV;
}
// 這個人：屋裡（或地城裡）只留節日；32 yimask（時疫，evt_plague.js 直接改在基本樣子上）
function lwKey(e, base) {
  if (e.x === undefined) return base.yimask ? 32 : 0;   // 不在地上的（名冊的頭像）：只要固定樣子
  let k = lwEnv(); if (!outdoors() || BIN[K(e.x, e.y)] >= 0) k &= 16;
  return k | (base.yimask ? 32 : 0);
}
function lwState(f, k, d, occ, fem) {
  if (!k) return f;
  const o = Object.assign({}, f), seed = d.id + '#' + (d.pid || 0);
  if (k & 32) o.yimask = 1;
  if (k & 16 && !LW_NOFEST.has(occ)) {
    if (lwHex(o.cloth)) o.cloth = lwVivid(o.cloth);
    if (fem && !f.kid && !/^(veil|nuo|hood|douli|helmet|furcap)$/.test(o.head)) o.flower = lwPick(['#e86a8a', '#f0c040', '#e8e0f0', '#e0503a'], seed, 'fl');
  }
  if (k & 1) {
    const armored = /^(armor|plate)$/.test(o.body), poor = /^(rag)$/.test(o.body) || /^(beggar|refugee)$/.test(occ);
    if (o.kid || armored || poor || o.body === 'kasaya') o.scarf = 1;
    else {   // 八成換皮襖（三成再戴皮帽），其餘皮帽圍巾：一眼看得出冬天大家穿厚了
      const cap = () => { if (LW_HAIRHEAD.has(o.head)) { o.head = 'furcap'; o.hat = lwMix(o.cloth && lwHex(o.cloth) ? o.cloth : '#6e4a2e', '#4a3020', .5); } };
      if (lwR(seed, 'win') < .8 && !/^(cloak|furcoat|suoyi)$/.test(o.body)) { o.body = 'furcoat'; if (lwR(seed, 'wcap') < .3) cap(); }
      else { cap(); o.scarf = 1; if (o.body === 'bare') o.body = 'short'; }
    }
  }
  if (k & 2) {
    if (LW_WORK.has(occ) && !o.kid) { o.head = 'douli'; delete o.hat; o.body = 'suoyi'; }
    else o.wet = 1;
  }
  if (k & 4) o.snowy = 1;
  if (k & 8 && !o.kid && (occ === 'watch' || occ === 'travel' || ((occ === 'soldier' || occ === 'constable') && (d.patrolHy || d.patrol || /巡|夜/.test(lwText(d)) || (d.sched && d.sched.length > 2))))) o.hand = 'lantern';
  return o;
}

/* ---------- 對外 ---------- */
// 一句話（art_bust.js lookDesc）分男女用
const lwFemOf = (e) => { const d = DEF[e.def]; return !!(d && d.look && !d.look.spr && lwFixed(d, d.look).fem); };
const LW_FIX = new WeakMap();   // 基本樣子 → Map(人的代號 → { f 固定樣子, occ, st Map(狀態鍵 → 樣子) })
function lwFixed(d, base) {
  let m = LW_FIX.get(base); if (!m) LW_FIX.set(base, m = new Map());
  let c = m.get(d.id);
  if (!c || c.n !== d.n) {
    const sig = LOOK_SIG[d.id] && LW_ORIG[d.id] === base;
    const st = SEAT[d.id] ? lwSeat(d) : null;
    c = { n: d.n, occ: lwOcc(d), fem: lwFem(d, base, st), st: new Map(), f: sig ? Object.assign({}, base, LOOK_SIG[d.id]) : d.lookAsIs ? Object.assign({}, base) : lwUnique(d, base, st) };   // 開局後才建的人（難民隊、遺屬、貨郎…）也推；只有明確標了 lookAsIs 的（測試臨時建的人）照給的樣子
    delete c.f.yimask;   // 時疫的口罩是 evt_plague.js 隨時改在基本樣子上的，交給狀態層
    m.set(d.id, c);
  }
  return c;
}
// 同組裡排在前面的人用掉的輪廓（他們各自也只看更前面的，所以不管先算誰結果都一樣）；撞到就換下一種組合
function lwUnique(d, base, st) {
  lwIdx(d); const gi = LW_GRP[d.id]; let f, taken = null;
  if (gi) { taken = new Set(); let me = false; for (const id of LW_MEM[gi.g]) { if (id === d.id) { me = true; continue; } const x = DEF[id], L = x && x.look; if (me && !(x && x.lookAsIs)) continue;   /* 排在後面但樣子寫死的人（lookAsIs）也要避開 */ if (L && !L.spr && !L.mist && !L.zz && !L.fd && !(LOOK_SIG[id] && LW_ORIG[id] === L)) taken.add(lwSil(lwFixed(x, L).f)); } }
  for (let b = 0; b < 16; b++) { f = lwDerive(d, base, st, b); if (!taken || !taken.has(lwSil(f))) break; }
  return f;
}
function lookOf(e) {
  const d = DEF[e.def], base = d && d.look;
  if (!base || base.spr || base.mist || base.zz || base.fd || base.head === 'skull' || LW_SKIP.test(d.id)) return base;   // fd：火併的人另有兵器與令旗（art_evt3.js）
  const c = lwFixed(d, base), k = lwKey(e, base);
  let v = c.st.get(k); if (!v) c.st.set(k, v = lwState(c.f, k, d, c.occ, c.fem));
  return v;
}

/* ---------- 人形的敵人 ---------- */
const FOE_SIG = {
  bandit: { head: 'band', hat: '#3a3430', body: 'leather', cloth: '#4a4038', hand: 'axe', mask: 1, scar: 1 },   // 劫匪：嘍囉
  qq_hunter: { head: 'hood', body: 'short', cloth: '#4a4038', hand: 'club', mask: 1, build: 'thin' },   // 斷路幫追兵：嘍囉
  qq_tou: { head: 'band', hat: '#3a3430', patch: 1, body: 'cloak', cloth: '#5a3a2a', trim: '#3a2a22', hand: 'saber', build: 'tall', beardStyle: 'full' },   // 斷路幫頭目
  qq_biao: { head: 'band', hat: '#c2402e', body: 'leather', hand: 'spear', back: 'sword', scar: 1 },   // 被買通的鏢師
  deserter: { head: 'wild', body: 'armor', hand: 'saber', blood: 1, beardStyle: 'stubble' },   // 逃兵：破甲、沒盔
  hs_hunter: { head: 'hood', body: 'cloak', cloth: '#2a2733', trim: '#1e1a26', pants: '#1e1a22', mask: 1, hand: 'sword', waist: 'knife' },   // 黑水殺手
  hs_hunter2: { head: 'helmet', plume: 1, body: 'cloak', cloth: '#2a2733', trim: '#3a2a4a', pants: '#1e1a22', hand: 'saber', build: 'tall', beardStyle: 'full' },   // 黑水精銳：頭目
  je_cultist: { head: 'hood', body: 'robe', cloth: '#6a2a2a', trim: '#3a1a1a', mask: 1, hand: 'staff' },   // 拜裂教徒
  cult_hunter: { head: 'nuo', body: 'cloak', cloth: '#4a1a22', trim: '#2a1418', hand: 'saber', build: 'tall' },   // 淵門的追手：儺面的是頭目
  cult_smash: { head: 'band', hat: '#c2402e', body: 'short', hand: 'club', build: 'stout', beardStyle: 'full' },   // 砸壇的祀社漢子
  jy_hunter: { head: 'veil', hat: '#2a1a2a', body: 'cloak', cloth: '#2a1a2a', trim: '#1a1418', hand: 'sword', eye: 'narrow' },   // 契債人
  gk_hunter: { head: 'furcap', hat: '#6a5a3a', body: 'leather', hand: 'bow', waist: 'knife', beardStyle: 'stubble' },   // 山獵盟獵手
  soldier_dead: { hand: 'spear', back: 'shield' }   // 遠征亡卒（骷髏、舊甲）
};
const LW_FOE = new Map();   // mon → [FOE_SPR 原物件, 樣子]
function foeLook(mon) {
  const src = FOE_SPR[mon], hit = LW_FOE.get(mon); if (hit && hit[0] === src) return hit[1];
  let v;
  if (typeof src !== 'object' || !src) v = { spr: src || 'wolf' };
  else {
    const b = mon.replace(/_e$/, ''), sig = FOE_SIG[mon] || FOE_SIG[b];
    v = sig ? Object.assign({}, src, sig, mon !== b ? { build: 'tall', plume: 1 } : null) : src;   // 精英：高一點、盔上有羽
    const F = /^tn_(fm|ba|bb)$/.test(mon) && FOE[mon];   // 比武大會的對手（evt_fest.js 每場換一個 FOE_SPR）：照名字推成習武的人
    if (F && !src.spr) v = lwDerive({ id: 'tn:' + F.name, n: F.name, role: '比武', job: 'soldier', map: typeof TN !== 'undefined' ? TN.rmap : '' }, src, null);
  }
  LW_FOE.set(mon, [src, v]); return v;
}
