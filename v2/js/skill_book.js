'use strict';
/* V2-WC 書（SPEC-V2-SKILL 5.2）：書的物品、讀書、看不懂的之後自動讀通、方子抄本、說明卡、上架、鎮西書攤。
 *
 * 書從登記表生（開局、讀檔時 skFix 之後掃 SKT，別人的 skx_*.js 比本檔晚載入）：
 *   每條帶 bk: { n, price, at:[鋪子代號], drop } 的本事 → 物品 bk_<本事id>（類別 book，名字 bk.n），D.book 補上這個 id。
 *   同名的書（一本教兩條）：每條本事各有自己的物品 id（掉落照舊給 bk_<本事id>），但讀任何一本同名的書都教所有同名的本事；店裡同名的只上架第一本。
 *   書名一樣就算同一本；價錢、去處取第一條的，at 取聯集。
 * 先放的三本（WC_SEED）：《行旅備要》《本草拾遺》《食單》。那三條本事歸別的工項登記；登記了同名的書，種子那本就退下、只留物品 id（舊檔有的照樣能讀，讀了教登記的那條）。
 * 讀：行囊裡點「讀」。熟練夠：跑條兩個時辰、學會、日誌寫讀懂了什麼；書留著，P.bkDone 記「讀過」。熟練不夠：只花半個時辰，日誌「看不懂——刀劍還差 12 級」，記進 P.skRead；
 *   之後熟練升到門檻那一刻（包 skLvUp），身上還有這本就自動讀通。第一次讀通一本書：該項熟練一筆經驗 WC_XP。
 * 方子抄本 rx_*（sick_data.js）併進同一套：點「讀」學會那張方子（P.learned）。殘卷 scroll_*／殘頁 page_* 照舊走 magic.js readScroll，說明卡同一個樣子。
 * 存檔：P.bkDone { 書名: 讀通那天 }（缺了補 {}）；P.skRead 照骨架。
 * 物件編號：1420 鎮西書攤。 */
const WC_XP = 16;                 // 讀通一本書、請教成一次：該項熟練一筆經驗（多數動作一次 1–3 點，約等於做 8 次）
const WC_READ = 120, WC_SKIM = 30;   // 讀懂：兩個時辰；看不懂：半個時辰
// 鋪子代號 → 店（SHOPS 鍵）；fest：節攤（fest_local.js FL_GOODS 的第幾攤：2 圍獵炙肉攤、4 開秤鹽攤）
const WC_AT = {
  shutan: { n: '鎮西書攤', shops: ['wc_shutan'] },
  zahuo: { n: '各鎮雜貨鋪', shops: ['hy_market', 'dy_market', 'xk_shop', 'zz16_0'] },
  yaopu: { n: '藥鋪', shops: ['hy_apoth', 'dy_apoth', 'zx_apoth', 'xk_herb'] },
  tiepu: { n: '鐵鋪', shops: ['hy_smith', 'dy_smith', 'zx_forge'] },
  pipu: { n: '皮匠鋪', shops: ['hy_leather'] },
  kezhan: { n: '客棧', shops: ['hy_inn', 'dy_inn', 'zx_inn'] },
  tianxing: { n: '天星分號', shops: ['hy_market', 'zx_market'] },
  guishi: { n: '鬼市', shops: ['wc_guishi'] },          // 鬼市的牙郎只收不賣：書由巷裡看貨的人擺（gs_k1）
  heishi: { n: '岔口黑攤', shops: ['heitan_0'] },
  junxu: { n: '白虎營軍需官', shops: ['zx_camp'] },
  faqiu: { n: '發丘門的摸金頭', shops: ['wc_faqiu'] },   // 摸金頭本來不做買賣：給他一個包袱
  bailie: { n: '水寨貨棚', shops: ['fz06_0'] },          // 拜裂教的巫祝是怪、不交易：掛在替巫祝收貨的沼民寨主
  fest: { n: '節慶的攤子', fest: [2, 4] }
};
// 新設的店：鎮西書攤、鬼市看貨的、摸金頭（只賣；書攤收書與抄本）
const WC_NEW = { wc_shutan: { n: '鎮西書攤', who: 'wc_shutan', cash: 150 }, wc_guishi: { n: '鬼市的書販', who: 'gs_k1', cash: 100 }, wc_faqiu: { n: '摸金頭的包袱', who: 'fz_mojin', cash: 100 } };
// 鎮西書攤是規格寫的總書攤，三本也擺在那裡（合併後照登記的 at）
const WC_SEED = [
  { id: 'bk_wc_xinglv', n: '行旅備要', price: 50, at: ['kezhan', 'zahuo', 'shutan'], prof: 'ying', lv: 35, what: '雨裡生火', d: '雨雪天也生得起火，柴多耗一份。' },
  { id: 'bk_wc_bencao', n: '本草拾遺', price: 60, at: ['yaopu', 'shutan'], prof: 'cai', lv: 35, what: '採不傷根', d: '你採過的藥草隔天有三成多長一株。' },
  { id: 'bk_wc_shidan', n: '食單', price: 40, at: ['kezhan', 'shutan'], prof: 'peng', lv: 15, what: '家常味', d: '自己做的熟食多飽一成。' }
];
const WC_BK = {};   // 物品 id → 書名
const WC_BN = {};   // 書名 → { ids 物品, sk 本事 id, price, at, drop, seed }
TYPE_NAME.book = '書';

/* ---------- 圖：書（物品圖示 wc_book）、鎮西書攤（物件 1420） ---------- */
const WC_ICONS = {
  wc_book: { palette: { 0: '#0d0c0a', r: '#5a2418', R: '#8f3a2a', h: '#b8584a', W: '#efe6cf', w: '#c9bc9a', Y: '#e8d28a', y: '#a8884a' }, rows: [
    '................', '..00000000000...', '.0hhhhhhhhhR00..', '.0hRRRRRRRRR0W0.', '.0hR0000000R0W0.', '.0hR0YYYYY0R0W0.', '.0hR0yyyyy0R0W0.', '.0hR0000000R0W0.',
    '.0hRRRRRRRRR0W0.', '.0hRRRRRRRRR0W0.', '.0hRRRRRRRRR0W0.', '.0hRRRRRRRRR0w0.', '.0rrrrrrrrrr0w0.', '.000000000000w0.', '..000000000000..', '................'] }
};
{ const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => WC_ICONS[id] ? { rows: WC_ICONS[id].rows.slice(), palette: Object.assign({}, WC_ICONS[id].palette), size: 16 } : RAW0(id);
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!WC_ICONS[id] || HAS0(id); }
O.WC_SHUTAN = 1420;
ODEF[O.WC_SHUTAN] = { n: '書攤', b: true, s: false, l: 0, t: '一張長桌，線裝書一疊一疊碼著，抄本、方子用石頭壓住。攤主在後頭看著。', mini: '#a8704a' };
{ const br0 = buildRoadSprites; buildRoadSprites = function () {
  br0();
  const wood = ['#3a2618', '#5a3c26', '#7a5434', '#9a7048'];
  defObj(O.WC_SHUTAN, 16, 26, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.2)', 1, 24, 14, 1); R(g, 'rgba(20,16,30,.26)', 0, 25, 16, 1);
    R(g, OUT, 0, 13, 16, 11); R(g, wood[2], 1, 14, 14, 4); R(g, wood[3], 1, 14, 14, 1); for (const x of [1, 13]) R(g, wood[1], x, 18, 2, 6);
    for (const x of [0, 14]) { R(g, OUT, x, 0, 2, 14); R(g, wood[1], x, 1, 1, 12); }
    R(g, OUT, 0, 0, 16, 4); for (let x = 1; x < 15; x += 2) R(g, x % 4 === 1 ? '#e8e0d0' : '#2f4a6a', x, 1, 2, 2);   // 藍白相間的布篷
    // 桌上：一疊藍皮、一疊紅皮的書，一卷攤開的方子
    for (const [x, c] of [[2, '#2f4a6a'], [6, '#8f3a2a']]) { R(g, OUT, x, 7, 4, 7); for (let y = 8; y < 13; y += 2) { R(g, c, x + 1, y, 2, 1); R(g, '#efe6cf', x + 1, y + 1, 2, 1); } }
    R(g, OUT, 10, 10, 5, 4); R(g, '#efe6cf', 11, 11, 3, 2); R(g, '#5a5040', 11, 11, 3, 1);
  });
  if (SEASON === 3 && typeof snowCap === 'function') for (const fs of OBJSPR[O.WC_SHUTAN].v) for (const c of fs) snowCap(c, O.WC_SHUTAN);
}; }

/* ---------- 鎮西書攤：市集空地的一個攤、一個攤主 ---------- */
const WC_STALL = [73, 48], WC_MAN = [73, 49];
DEF.wc_shutan = { id: 'wc_shutan', n: NPC_GEN.nameOf('wc_shutan', 'trader', 'm'), role: '書攤攤主', job: 'trader', temper: 'quiet', lvl: 2, per: 4, map: 'zhenxi', shop: 'wc_shutan',
  look: { head: 'hat', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#3e5068', trim: '#c9c2b0', hat: '#2a2a30' },
  pos: WC_MAN.slice(), sched: [[6, WC_MAN[0], WC_MAN[1], 0], [19, 63, 62, 2]],
  lines: ['「刀譜、藥書、食單，識字的都來翻翻。」', '「看不懂的書別急著扔，練到了自然就懂。」', '「方子抄本也收，抄得工整的多給。」'] };
AFF_GIFT.wc_shutan = ['tea', 1];
ZX_NPCS.push(DEF.wc_shutan);   // 第一次進鎮西時跟著產生（map_zhenxi.js init）
{ const b0 = MAPS.zhenxi.build; MAPS.zhenxi.build = function () { b0(); OB[K(...WC_STALL)] = O.WC_SHUTAN; OB[K(...WC_MAN)] = 0; }; }
// 舊檔已經來過鎮西：攤主補上
{ const NS0 = npcSync; npcSync = function () { NS0(); if (S && S.ents && mapId() === 'zhenxi' && !S.ents.some(e => e.def === 'wc_shutan')) { const n = mkNpc(DEF.wc_shutan); S.ents.push(n); placeNear(n, WC_MAN[0], WC_MAN[1]); } }; }
BUY_W.book = '書與抄本';   // 買賣鈕的小字：收書與抄本（panel_talk.js shopNote）
SHOPS.wc_shutan = { n: '鎮西書攤', buys: ['book'], only: [], stock: [['rx_r_zx', 1, 30], ['rx_r_qh', 1, 30]].filter(r => ITEMS[r[0]]) };
SHOP_CASH.wc_shutan = WC_NEW.wc_shutan.cash;

/* ---------- 方子抄本併進書 ---------- */
for (const id in ITEMS) { const D0 = SHL_DATA.ITEMS[id]; if (D0 && D0.type === 'rx') Object.assign(ITEMS[id], { t: 'book', rx: D0.rx, verb: '讀', w: 0 }); }

/* ---------- 掃登記表：生書、上架（開局、讀檔時 skFix 之後） ---------- */
function wcBookItem(id, n, price, pf) { if (!ITEMS[id]) ITEMS[id] = { n, t: 'book', v: price, w: 1, ic: 'wc_book', verb: '讀' }; if (pf) ITEMS[id].bkPf = pf; WC_BK[id] = n; }
// 書的圖示：同一個封皮，封面印上那一項熟練的圖樣（不然書攤上一排書長得一模一樣）
const WC_ICO = new Map();
{ const I0 = itemIcon16; itemIcon16 = function (id) {
  const pf = ITEMS[id] && ITEMS[id].bkPf; if (!pf || typeof wbArt !== 'function') return I0(id);
  if (!WC_ICO.has(id)) { const [c, g] = mkc(16, 16), a = wbArt(WB_PROF_ART[pf] || 'sword'); g.imageSmoothingEnabled = false; g.drawImage(I0(id), 0, 0);
    g.fillStyle = '#efe6cf'; g.fillRect(3, 3, 9, 9); if (a) g.drawImage(a, 3, 3, 9, 9); WC_ICO.set(id, c); }
  return WC_ICO.get(id);
}; }
function wcScan() {
  for (const D of Object.values(SKT)) {
    if (!D.bk || !D.bk.n) continue;
    const id = 'bk_' + D.id, B = WC_BN[D.bk.n] && !WC_BN[D.bk.n].seed ? WC_BN[D.bk.n] : (WC_BN[D.bk.n] = { ids: [], sk: [], price: D.bk.price || 50, at: [], drop: D.bk.drop || '' });
    wcBookItem(id, D.bk.n, B.price, D.prof);
    if (!B.ids.includes(id)) B.ids.push(id); if (!B.sk.includes(D.id)) B.sk.push(D.id);
    for (const a of D.bk.at || []) if (!B.at.includes(a)) B.at.push(a);
    if (!B.drop && D.bk.drop) B.drop = D.bk.drop;
    if (!D.book) D.book = id; else if (![].concat(D.book).includes(id)) D.book = [].concat(D.book, id);
  }
  for (const s of WC_SEED) {   // 種子：沒人登記同名的書才上架；物品 id 一直留著
    const B = WC_BN[s.n];
    if (!B) WC_BN[s.n] = { ids: [s.id], sk: [], price: s.price, at: s.at.slice(), drop: '', seed: s };
    else if (!B.seed) { if (!B.ids.includes(s.id)) B.ids.push(s.id); wcUnshelf(s.id); }   // 有人登記了同名的書：種子下架
    wcBookItem(s.id, s.n, s.price, s.prof);
  }
  const only = SHOPS.wc_shutan.only;
  for (const id in ITEMS) if ((ITEMS[id].t === 'book' || ITEMS[id].t === 'scroll') && !only.includes(id)) only.push(id);
  for (const n in WC_BN) { const B = WC_BN[n]; for (const a of B.at) wcShelf(a, B.ids[0], B.price); }
}
function wcUnshelf(id) {
  const out = (a) => { for (let i = a.length - 1; i >= 0; i--) if ((a[i].id || a[i][0]) === id) a.splice(i, 1); };
  for (const sh in SHOPS) { out(SHOPS[sh].stock); if (SHOPS[sh].wcBooks) out(SHOPS[sh].wcBooks); if (S && S.shops && S.shops[sh]) out(S.shops[sh]); }
  if (typeof FL_GOODS !== 'undefined') for (const v in FL_GOODS) out(FL_GOODS[v]);
}
function wcShop(sh) {
  if (SHOPS[sh]) return SHOPS[sh];
  const W = WC_NEW[sh]; if (!W) return null;
  SHOPS[sh] = { n: W.n, stock: [] }; SHOP_CASH[sh] = W.cash;
  if (DEF[W.who] && !DEF[W.who].shop) DEF[W.who].shop = sh;
  return SHOPS[sh];
}
function wcShelf(code, id, price) {
  const A = WC_AT[code]; if (!A) return;
  for (const v of A.fest || []) if (typeof FL_GOODS !== 'undefined' && FL_GOODS[v] && !FL_GOODS[v].some(r => r[0] === id)) FL_GOODS[v].push([id, 1, price]);
  for (const sh of A.shops || []) {
    const Sh = wcShop(sh); if (!Sh || Sh.dark) continue;
    if (!Sh.stock.some(r => r[0] === id)) Sh.stock.push([id, 1, price]);
    if (Sh.daily && !Sh.wcBooks) { const d0 = Sh.daily, mine = Sh.wcBooks = []; Sh.daily = function () { const r = d0.apply(this, arguments); for (const [i, n] of mine) if (!r.some(x => x.id === i)) r.push({ id: i, n }); return r; }; }
    if (Sh.wcBooks && !Sh.wcBooks.some(r => r[0] === id)) Sh.wcBooks.push([id, 1]);
    if (S && S.shops && S.shops[sh] && !S.shops[sh].some(x => x.id === id)) S.shops[sh].push({ id, n: 1 });   // 讀檔：架上補一本
  }
  for (const sh of A.shops || []) if (S && S.shops && SHOPS[sh] && !S.shops[sh]) S.shops[sh] = SHOPS[sh].stock.map(([i, n]) => ({ id: i, n }));
}
{ const f0 = skFix; skFix = function () { f0(); P.bkDone = P.bkDone || {}; wcScan(); }; }
// 書的去處：「鎮西書攤、鬼市有賣・120 兩・古墓寶箱」
SK_BOOK_HOOK = (b, D) => {
  const B = WC_BN[WC_BK[b]]; if (!B) return '';
  const at = B.at.map(a => WC_AT[a] && WC_AT[a].n).filter(Boolean);
  return [at.length ? `${at.join('、')}有賣・${B.price} 兩` : '', B.drop].filter(Boolean).join('・');
};

/* ---------- 書教什麼、說明卡 ---------- */
// 這本書（或殘卷、殘頁）教的本事
function wcSkOf(id) {
  const B = WC_BN[WC_BK[id]]; if (B) return B.sk.map(k => SKT[k]).filter(Boolean);
  const D0 = SHL_DATA.ITEMS[id] || {}, k = D0.spell || D0.skill;
  return Object.values(SKT).filter(D => [].concat(D.book || []).includes(id) || (k && D.id === k));
}
const wcDone = (id) => !!(P.bkDone || {})[ITEMS[id].n];
function wcCard(id) {
  const I = ITEMS[id], out = [];
  if (I.rx) {
    const R = CK.yao.recipes.find(r => r.id === I.rx), have = learned().includes(I.rx);
    out.push(`方子：${R ? R.name : I.n}${R && R.eff ? '（' + R.eff + '）' : ''}`, have ? '這張方子你會了' : '還不會・點「讀」學會');
  } else {
    const sk = wcSkOf(id), seed = WC_BN[I.n] && WC_BN[I.n].seed;
    if (!sk.length && seed) out.push(`講的是「${seed.what}」：${seed.d}`, `要${PROF[seed.prof].name} ${seed.lv} 級・你現在 ${profLv(seed.prof)} 級——書上的法子還用不上`);
    for (const D of sk) {
      const now = profLv(D.prof), d = D.lv - now, P0 = PROF[D.prof].name;
      out.push(`教〈${D.n}〉（${P0}）：${D.d}`);
      out.push(hasSk(D.id) ? `要${P0} ${D.lv} 級・已經學會` : `要${P0} ${D.lv} 級・你現在 ${now} 級——${d > 0 ? `還看不懂（差 ${d} 級）` : '看得懂'}`);
    }
    if (!sk.length && !seed) return '';
  }
  if (WC_BK[id] && wcDone(id)) out.push('讀過');
  return out.join('\n');
}
{ const fx0 = itemFx; itemFx = function (it) { const I = ITEMS[it.id], c = I && (I.t === 'book' || I.t === 'scroll') ? wcCard(it.id) : ''; return c || fx0(it); }; }

/* ---------- 讀 ---------- */
let WC_PEND = [];   // 自動讀通時的熟練經驗：等 gainProf 這一次跑完再給（升級迴圈裡不再疊一層）
function wcFirst(n, prof) { if (!P.bkDone[n]) { P.bkDone[n] = day(); return gainProf(prof, WC_XP); } return 0; }
function wcRead(idx) {
  const it = P.inv[idx]; if (!it) return; const I = ITEMS[it.id];
  if (I.rx) {
    const R = CK.yao.recipes.find(r => r.id === I.rx);
    if (learned().includes(I.rx)) return log(`這張方子你會了：「${R ? R.name : I.n}」。`);
    return actRing(WC_READ, '讀方子', () => {
      passTime(WC_READ, { safe: 1 }); if (S.over) return;
      learned().push(I.rx); log(`照著抄本把「${R ? R.name : I.n}」的方子記熟了${R && R.eff ? '：' + R.eff : ''}。`, 'good');
      wcFirst(I.n, 'yao'); UI.refresh();
    }, { anim: 'sit' });
  }
  const B = WC_BN[WC_BK[it.id]], sk = wcSkOf(it.id), left = sk.filter(D => !hasSk(D.id));
  if (!sk.length) {   // 種子書，那條本事還沒登記
    const s = B && B.seed;
    return actRing(WC_SKIM, '翻書', () => { passTime(WC_SKIM, { safe: 1 }); log(s ? `《${I.n}》講的是${s.what}：${s.d}——翻了一遍，書上的法子一時還用不上。` : `《${I.n}》翻了一遍，沒讀出什麼。`); UI.refresh(); }, { anim: 'sit' });
  }
  if (!left.length) return log(`《${I.n}》裡的東西你都會了。`);
  const can = left.filter(D => profLv(D.prof) >= D.lv);
  for (const b of B.ids) (P.skRead || (P.skRead = {}))[b] = 1;   // 讀過（看不懂的那幾條之後自動讀通）
  if (!can.length) {
    const D = left.reduce((a, x) => (x.lv - profLv(x.prof) < a.lv - profLv(a.prof) ? x : a));
    return actRing(WC_SKIM, '翻書', () => {
      passTime(WC_SKIM, { safe: 1 }); if (S.over) return;
      log(`《${I.n}》看不懂——${PROF[D.prof].name}還差 ${D.lv - profLv(D.prof)} 級。等練到了，書帶在身上自然讀得通。`, 'bad'); UI.refresh();
    }, { anim: 'sit' });
  }
  actRing(WC_READ, '讀書', () => {
    passTime(WC_READ, { safe: 1 }); if (S.over) return;
    for (const D of can) learnSk(D.id, 'book', `讀通了《${I.n}》：〈${D.n}〉——${D.d}`);
    wcFirst(I.n, can[0].prof); UI.refresh();
  }, { anim: 'sit' });
}
{ const u0 = useItem; useItem = function (idx) { const it = P.inv[idx]; if (it && ITEMS[it.id] && ITEMS[it.id].t === 'book') return wcRead(idx); return u0(idx); }; }
// 熟練升到門檻：讀過看不懂、身上還帶著的書，自動讀通
function wcAuto(prof) {
  let n = 0; const seen = new Set();
  for (const b in P.skRead || {}) {
    const name = WC_BK[b], B = WC_BN[name]; if (!B || seen.has(name)) continue; seen.add(name);
    if (!B.ids.some(i => countItem(i))) continue;
    const got = B.sk.map(k => SKT[k]).filter(D => D && D.prof === prof && !(D.id in skMap()) && profLv(D.prof) >= D.lv);
    for (const D of got) n += learnSk(D.id, 'book', `${PROF[prof].name}到了，翻開身上那本《${name}》，這回讀通了：〈${D.n}〉——${D.d}`) ? 1 : 0;
    if (got.length && !P.bkDone[name]) { P.bkDone[name] = day(); WC_PEND.push(prof); }
  }
  return n;
}
{ const lv0 = skLvUp; skLvUp = function (prof, lv) { return lv0(prof, lv) + wcAuto(prof); }; }
{ const g0 = gainProf; gainProf = function (id, base, dl) { const r = g0(id, base, dl); while (WC_PEND.length) gainProf(WC_PEND.shift(), WC_XP); return r; }; }
