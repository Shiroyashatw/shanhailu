'use strict';
/* 第 42 批 2J 全線實走之後補的：說明（H）「出門」頁、三個「第一次」、幾條買來的東西不算收穫的路。
 * 第一次（各說一次，記在 S.flags）：tjYx 第一次打開委託榜、tjWn 第一次受傷、tjBag 第一次留下行囊。
 *   受傷與留下行囊那一刻別項已經說了「怎麼了、去哪」（wound.js wnSay、daoxia.js 醒來那句），這裡只補它們沒說的規矩，不重複。 */

/* ---------- 說明（H）「出門」頁：圖示配短句 ---------- */
const tjIc = (u) => `<img src="${u}" alt="" style="width:16px;height:16px;vertical-align:-3px;margin-right:4px;image-rendering:pixelated">`;
function tjPage() {
  const rows = [
    [HU_ART.trip ? huIco('trip') : icoURL('ui_explore'), '一趟', '走出鎮子就算出門，走回任何一個鎮（或自己的家）就結束：訊息列結一句，角色面板「行程」頁記一筆。在外時資訊列寫第幾天、收穫值幾兩'],
    [itemIconURL('bag_travel'), '收穫', '在外面撿的、打的、採的、開箱的才算，買的不算。都背在身上，回鎮才脫得了手'],
    // 委託榜（第 43 批 3A）：五種類型各一行，規矩一行
    [qbIco('kill'), '討伐', '打倒某種怪或獸幾隻。只算接下之後親手打倒的'],
    [qbIco('bounty'), '懸賞', '指名的一個。不用接，誰打倒誰領，信物帶到任何一塊委託榜交。不佔手上的張數'],
    [qbIco('collect'), '收購', '交某樣東西幾份。贓物也收，乾淨的先扣'],
    [qbIco('deliver'), '送貨', '先付押金、拿包裹，送到指定的那塊委託榜交，押金一起退。逾期沒收'],
    [qbIco('dun'), '地城', '探（走到第幾層）、清（打倒首領）、取（帶回那裡才有的東西）、尋（找回上一隊留下的東西）'],
    [qbIco('all'), '委託榜', `十個鎮各一塊，每天清晨換。手上的委託不分類型共用一個數（人緣越好越多，沒有人緣的鎮 ${QB.fixMax} 張）。討伐、收購、地城辦成了回任何一塊委託榜交；逾期撕榜。險度看色點：綠穩、黃吃力、紅凶險`],
    [itemIconURL('bread'), '行囊單', '背包上方一排：吃的、光、生火、傷藥、解毒、禦寒，紅的不夠。賣這些的鋪子裡按「照單補齊」'],
    [itemIconURL('lantern'), '樓梯口', '站在往下的樓梯上，提示列攤開：再往下多險、東西還撐多久、身上的收穫值多少。回程卷軸、能歇的房間是見好就收的路'],
    [wbIcoURL('sk_sick_wound'), '傷', '皮肉、筋骨、內傷，各分輕重。包紮止住流血；在床上睡一夜好一級，大夫「治傷」當場好一級；露宿只有包紮過的輕皮肉傷會好'],
    [icoURL('dx_bag'), '倒下', `醒在那一區最近的鎮，救你的人收一半銀兩，身上帶一處重傷（灰窯原、古窯是輕傷）。這一趟的收穫留成遺落的行囊，${DX_N.DAYS} 天內回去撿；帶出門的東西都還在`],
    [statIcon('hp'), '新手', `開局前 ${WN.EARLY} 天不受傷、倒下不留行囊`]
  ];
  return `<div class="keys">${rows.map(([u, k, t]) => `<b>${tjIc(u)}${k}</b><span>${t}</span>`).join('')}</div>`;
}
{ const HP0 = helpPages; helpPages = function () { return HP0().concat([['出門', tjPage()]]); }; }
HELP_GROUP[2].splice(1, 0, '出門'); HELP_LEAD['出門'] = '接一張委託、備貨、下地城、帶著傷和收穫回鎮：一趟怎麼算、傷怎麼好、倒下會怎樣。';

/* ---------- 三個第一次 ---------- */
function tjOnce(k, line) { if (!S || S.flags[k]) return; S.flags[k] = 1; log(line, 'sys'); }
// 第一次打開委託榜（哪一塊都算）
const tjYxLine = () => `委託榜：上面一排是類型，色點是險度，紅的行囊單是不夠。格子滑上去看規矩，說明（H）的「出門」頁有整套。`;
{ const BP0 = boardPanel; boardPanel = function () { const r = BP0.apply(this, arguments); tjOnce('tjYx', tjYxLine()); return r; }; }
// 第一次受傷：wnSay 說了是什麼傷、怎麼包紮；這裡補「不會自己好、怎麼好、在哪看」
{ const WA0 = wnAdd; wnAdd = function () { const r = WA0.apply(this, arguments); if (r) tjOnce('tjWn', '傷不會自己好：在床上睡一夜好一級，大夫「治傷」當場好一級，露宿只有包紮過的輕皮肉傷會好。下方狀態列的「傷」滑上去看影響。'); return r; }; }
// 第一次留下行囊：daoxia.js 醒來那句說了在哪、幾天；這裡補換輪與再倒一次的規矩
{ const RV0 = revive; revive = function () { const t0 = S && S.t, r = RV0.apply(this, arguments); if (S && S.dxbag && S.dxbag.t === t0) tjOnce('tjBag', '地城換了一輪，行囊會挪到那一層的入口；還沒撿回來又倒下一次，上一只就沒了。'); return r; }; }

/* ---------- 下到暗的地城、身上帶著光卻沒點：說一句怎麼點（實走時照單買了提燈，進窯只看見「四下漆黑」，不知道要在背包裡點） ---------- */
let TJ_DARK = '';   // 說過的那一張圖（換圖再說一次；不存檔）
{ const rh0 = refreshHUD; refreshHUD = function () {
  const r = rh0.apply(this, arguments);
  if (S && P && !S.over && !S.tut && TJ_DARK !== mapId()) {
    TJ_DARK = mapId(); const d = tpDun();
    const how = !d || !d.def.dark || lightVal() ? '' : countItem('lantern') && (P.lamp > 0 || countItem(DLT.lantern.oil)) ? '在背包裡點提燈「點燈」' : countItem('wood') && countItem('tinder') ? '在背包裡點木柴「點火把」' : '';
    if (how) queueMicrotask(() => log(`看不見路？${how}。光還撐多久看背包上方的行囊單。`, 'sys'));   // 等進門那幾句說完
  }
  return r;
}; }

/* ---------- 買來的東西不算收穫：付錢與拿東西分在兩步的路（trip.js TP_BUY 的 shortcut） ---------- */
// 鬼市洗贓取回（black.js washOut：交貨時付錢、隔天取回自己的東西）、廟會套圈（season2.js：先買圈、一個一個丟）
for (const n of ['washOut', 'seRingThrow']) {
  if (typeof window[n] !== 'function') continue;
  const F0 = window[n], st = F0.st; window[n] = function () { TP_BUY++; try { return F0.apply(this, arguments); } finally { TP_BUY--; } };
  if (n === 'seRingThrow') Object.defineProperty(window[n], 'st', { get: () => F0.st, set: (v) => { F0.st = v; }, configurable: true });
  if (st !== undefined) F0.st = st;
}
