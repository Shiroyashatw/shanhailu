'use strict';
/* V2-JA 鎮西城的城鎮系統（接在 map_zhenxi.js 後面）：城況第三個鎮、第三套物價、將軍府的固定懸賞與王法罰金／自首／投白虎軍、
   白虎營軍需照軍階打折、洪爐會總坊與懸壺總社（行會、鍛爐、藥爐）、人事補位、天星精工大囊的聲望門檻；山會長案的畫面接到鎮西圖。
   數字照舊版 js/regions.js:218-223（城況、行情、懸賞）、js/region_zz.js:29-48（建築）、:159-172（各系統名單）、js/sites.js:56-66（第三套物價）。
   東口關盤查、牢、過路費在 map_zhenxi.js；山會的規則在 evt_fest.js。 */

/* ---------- 城況：鎮西城是第三個鎮（繁榮 60、財庫 600、治安 65、守備 3、稅率 1.94）；不在灰窯原，不吃獸潮 ---------- */
const ZXT = { START: { P: 60, T: 600, O: 65, Gnom: 3 }, BASE: { P_base: 60, O_base: 65, G0: 3 }, K_TAX: 1.94 };
TWD.START.zhenxi = ZXT.START; TWD.BASE.zhenxi = ZXT.BASE; TWD.K_TAX.zhenxi = ZXT.K_TAX;
TW_IDS.push('zhenxi'); TW_MAP.zhenxi = 'zhenxi';
// shortcut: 舊版人口上限 400（城況的 popCap）第二版沒有人口數，不做；有了人口再接
// 舊存檔的城況沒有鎮西：第一次讀到時照起手值補上
{ const tw0 = twS; twS = function () {
  const W = tw0();
  if (!W.zhenxi) { const s = ZXT.START; W.zhenxi = { P: s.P, O: s.O, T: s.T, Gnom: s.Gnom, Geff: s.Gnom, F: 0, debt: 0, rescueCd: 0, taxCut: 0, news: [], lv: '' }; W.zhenxi.lv = twLv(W.zhenxi); }
  if (!W.pulse.zhenxi) W.pulse.zhenxi = { P: 0, O: 0 };
  return W;
}; }
// 街上的路人、加派的巡邏（towns.js 的做法；鎮西的守備已經滿檔，加派那名平常不會出來）
TW_SPOT.zhenxi = [[30, 40], [38, 39], [44, 41], [58, 40], [62, 39], [66, 41], [72, 40], [78, 39], [82, 41], [53, 44]];
TW_PAT.zhenxi = [[8, 40, 40, 5], [11, 70, 40, 4], [14, 50, 30, 4], [17, 30, 40, 4], [20, 60, 50, 4]];
TW_HOME.zhenxi = 'zx_pat1'; TW_STALL.zhenxi = [[70, 38], [74, 42]];
for (let i = 0; i < 10; i++) { const [x, y] = TW_SPOT.zhenxi[i]; DEF['tw_zhenxi' + i] = twDef('tw_zhenxi' + i, '路人', '路人', TW_LOOK(i, 5), ['今天街上人不少。', '借過借過。', '聽說瘴澤那邊又不太平。', '……'], { pos: [x, y], sched: [[0, x, y, 3]], lively: 1 }); }
DEF.tw_pat_zhenxi = twDef('tw_pat_zhenxi', '白虎兵', '加派的巡邏', { head: 'helmet', hair: '#333', body: 'armor', cloth: '#2a2a34', pants: '#22222a', skin: 2 }, ['軍費有人出，這幾天多巡兩趟。', '站好，別擋道。'], { lvl: 9, guard: 1, brave: 1, pos: TW_PAT.zhenxi[0].slice(1, 3), sched: TW_PAT.zhenxi });
// 勢力面板的城況頁：三欄
document.head.insertAdjacentHTML('beforeend', '<style>.fac .towns { grid-template-columns: 1fr 1fr 1fr; }</style>');

/* ---------- 第三套物價（舊版 sites.js:56-66）：兩鎮平均 × 類別係數，夾在兩鎮價之間；瘴艾、蟾酥是鎮西自己的價 ---------- */
const ZX_PRICE = { from: ['huiyao', 'duyin'], cls: { ore: 1.1, herb: 1.1, potion: 0.9 }, items: { bread: 0.9, ration: 0.9, yam: 0.9, smoked: 0.9, salt: 0.8 }, own: { zhang_ai: 4, chan_su: 9 } };
function zxPrices() {
  const R = ZX_PRICE, A = SHL_DATA.PRICES[R.from[0]], B = SHL_DATA.PRICES[R.from[1]], T = {};
  for (const k of new Set(Object.keys(A).concat(Object.keys(B)))) {
    const a = A[k], b = B[k]; if (a === undefined || b === undefined) { T[k] = a === undefined ? b : a; continue; }
    const m = R.items[k] !== undefined ? R.items[k] : R.cls[SHL_DATA.ITEM_CLASS[k]] || 1;
    T[k] = Math.min(Math.max(a, b), Math.max(Math.min(a, b), Math.round(((a + b) / 2) * m)));
  }
  return Object.assign(T, R.own);
}
SHL_DATA.PRICES.zhenxi = zxPrices();
for (const id in ZX_SHOP) SHOPS[id].prices = SHL_DATA.PRICES.zhenxi;   // 收價照鎮西行情；架上的賣價照舊版是貨表的標價

/* ---------- 將軍府：懸賞榜（固定懸賞兩張）、王法罰金與自首、投白虎軍 ---------- */
const ZX_BOUNTIES = [{ id: 'b_zz_toad', town: 'zhenxi', g: '蟾', title: '瘴蟾 ×3', kind: 'kill', enemy: 'zz_toad', need: 3, reward: 45 },
  { id: 'b_zz_bandit', town: 'zhenxi', g: '囉', title: '窮奇嘍囉 ×2', kind: 'kill', enemy: 'zz_bandit', need: 2, reward: 40 }];
Q_BOARD.zhenxi = 'zx_fu';
for (const [id, ic] of [['zz_toad', 'leech'], ['zz_bandit', 'bandit']]) if (SHL_DATA.ENEMIES[id] && !SHL_DATA.ENEMIES[id].ic) SHL_DATA.ENEMIES[id].ic = ic;   // 榜上的圖示（舊版 region_zz.js 的 ic）
for (const b of ZX_BOUNTIES) if (!Q_FIXED.some(x => x.id === b.id)) Q_FIXED.push(b);
Object.assign(Q_FIX_MOD, { b_zz_toad: { where: '南門外・瘴澤的瘴蟾窩' }, b_zz_bandit: { where: '北門外・鎮西北郊的劫道口' } });
// 鎮西的榜只貼固定懸賞（舊版 QUEST_GEN 沒有鎮西的收購、獵殺、送貨）
{ const g0 = genQuests; genQuests = function (town) { if ((town || hereTown()) === 'zhenxi') return questMark(); return g0(town); }; }
YAMEN.push('zx_clerk');    // 補罰金（通緝以下、非重罪，0.5 × 賞金）、自首：panel_talk 的「鎮衙」鈕
BH_DESK.push('zx_clerk');  // 投白虎軍（mil_bh.js）

/* ---------- 白虎營軍需：在役的白虎軍照軍階打折（營兵九折、什長八五折、百夫長八折，同渡陰關軍械坊） ---------- */
// unshift：瘟疫測試把最後一個乘數當成疫價
PRICE_MULTS.unshift((e) => (shopOf(e) === 'zx_camp' && wlIn() ? MIL.DISC[milRank()] : 1));

/* ---------- 洪爐會總坊、懸壺總社：行會（入會、差事、升階）、鍛爐、藥爐 ---------- */
GUILD_OF.zx_smith = 'honglu'; GUILD_OF.zx_herb = 'xuanhu';
Object.assign(PERK_AT, { zx_forge: 'hy_smith', zx_apoth: 'hy_apoth' });   // 洪爐會、窯幫的鐵鋪好處，玄壺社的藥鋪好處，在總坊、總社也算（舊版 route_forge.js SMITHS、route_data.js at: ['apoth']）
PLACE_ST.duan.zx_forge = 'forge'; PLACE_ST.yao.zx_apoth = 'apoth';
{ const f0 = craftSkAt; craftSkAt = function (x, y, o) {
  const z = ZN[K(x, y)];
  if (z !== undefined && z === BIDX.zx_forge && (o === O.ANVIL || o === O.ZX_FORGE)) return 'duan';
  if (z !== undefined && z === BIDX.zx_apoth && (o === O.MSTOVE || o === O.TABLE)) return 'yao';
  return f0(x, y, o);
}; }

/* ---------- 人事：十棟的主事有職位，出缺照灰窯的規矩補（npcs.js；鎮西這張圖的清晨才補） ---------- */
for (const id of ['zx_star', 'zx_innk', 'zx_herb', 'zx_postm', 'zx_clerk', 'zx_qm', 'zx_cang', 'zx_medic', 'zx_smith', 'zx_monk']) if (DEF[id]) seatAdd(DEF[id], 'zhenxi');

/* ---------- 天星精工大囊：天星聲望 25 才賣（舊版 region_zz.js 貨表的 { star: 25 }） ---------- */
const ZX_FINE_REP = 25;
{ const b0 = buy; buy = function (e, i, n) {
  const sh = shopOf(e), s = sh === 'zx_market' && S.shops[sh] && S.shops[sh][i];
  if (s && s.id === 'bag_fine' && repOf('star') < ZX_FINE_REP) return `精工大囊只賣熟客：天星聲望要 ${ZX_FINE_REP}（你 ${Math.floor(repOf('star'))}）。`;
  return b0(e, i, n);
}; }

/* ---------- 山會：長案上的兵器、陪練的木屑（art_tourn.js）畫在鎮西圖 ---------- */
{ const f0 = MAPS.zhenxi.fx; MAPS.zhenxi.fx = function (now, x0, y0, x1, y1, na, post) { f0(now, x0, y0, x1, y1, na, post); if (typeof tournFx === 'function') { tournFx(now, x0, y0, x1, y1, na, post); tournSparFx(now, post); } }; }

/* ---------- 說明：鎮西的規矩 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), G = LAW.CHECK, SH = TN_TIERS.shan;
  p.push(['鎮西的規矩', kv([
    ['王法', `城牆裡算王法。治安 ${ZXT.START.O}、守備 ${ZXT.START.Gnom} 檔，有人看見你犯事的喊官機率是 0.25 + 0.004×治安 + 0.10×駐軍（起手 0.81，夜裡 ×0.7）。白虎兵都是差役：看見了自己上前盤查，巡街的兵聽到喊聲會跑過來`],
    ['東口關', `從東邊進門洞，嫌疑的人身上有贓物一半會被攔下翻擔子（有重罪一定翻），翻出東西兵頭上紅「！」，接著是受查、說情、塞錢、跑、動手；沒東西偶爾被瞄一眼；沒通緝的也一樣，身上帶記號貨每過一趟擲一次要不要翻（0.10＋0.05×件數，再乘鎮西的治安守備，最多五成）。通緝的要補罰金（0.2 × 賞金）、塞錢（罰金 ×${G.bribe}、${pc(G.bribeP)}）、潛入或離開；重犯只能潛入、自首、離開；死罪的守卒直接拿人。過了一次關，當天不再攔`],
    ['過路費', `二兩一天；白虎軍聲望 ${ZX_TOLL_FREE} 起免收`],
    ['牢', '在鎮西被拿下，關進將軍府西邊的牢（門 (18,13)）。刑期、逃獄、買通獄卒、贖罪照灰窯鎮衙的規矩'],
    ['將軍府', `門外的懸賞榜長期貼兩張：瘴蟾 ×3（45 兩）、窮奇嘍囉 ×2（40 兩），交了就撕。書辦那裡補罰金（通緝以下、沒有重罪，0.5 × 賞金）、自首、投白虎軍`],
    ['行情', '鎮西的收價是灰窯、渡陰關兩地的平均乘係數（礦、藥材 ×1.1，成藥 ×0.9，乾餅乾糧山藥燻肉 ×0.9，粗鹽 ×0.8），夾在兩地之間；瘴艾 4 兩、蟾酥 9 兩只有鎮西一帶收'],
    ['三個入口', `白虎營軍需官：在役的白虎軍營兵九折、什長八五折、百夫長八折。洪爐會總坊爐頭、懸壺總社藥師：入會、領差事，總坊的鐵砧與爐、總社的藥爐與桌子借得到。天星商號的精工大囊要天星聲望 ${ZX_FINE_REP}`],
    ['山會', `每年秋 ${SH.forge.days[0][1]} 日在總坊門口鍛劍、三日後在白虎營校場比武兩天（十六人四輪）。規則見「大會」頁`]])]);
  return p;
}; }
HELP_CAT['鎮西的規矩'] = 4;
