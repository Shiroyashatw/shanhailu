/* 《山海錄》數值抽查 1129：共用載入器與玩家驅動
 * 不開瀏覽器，直接在 Node 裡照 index.html 的順序載入遊戲邏輯（不載 UI、圖示、場景），
 * 得到與頁面裡同一份 window.SHL（game.js）、SHL_LAW、SHL_ROUTE。沒有 localStorage，存檔一律被 try/catch 吞掉。
 * 每次 fresh() 都重新 require（清快取），確保種子之間沒有殘留狀態（time.js 的 memo、game.js 的閉包變數）。
 * 與瀏覽器版的一致性用 tools/audit_crosscheck.js 對照（同種子同策略，頁面裡跑出相同結果）。
 */
'use strict';
const path = require('path');
const JS = path.join(__dirname, '../js');
// DEV-BAL2：DEV-CRAFT2 合併後 game.js 撿柴要讀 craft_forge.js 的 CD.FORGE_N，舊清單少這兩檔會在露宿撿柴時丟例外
// （兇名 200 種子裡 191 局中途中斷）。補上 craft_cook.js、craft_forge.js；其餘照報告當時的 13 檔。
// 動態地點與事件（dyn*.js）照報告的做法不載：策略腳本不會處理動態事件的對話，載了會卡在事件畫面裡餓死，量到的就不是數值。
// FIX-SURV：DEV-SICK 之後 index.html 多了 sick_data、sick、route_heal、peddler，預設清單補上（不補的話抽查量不到生病與流浪商人，數字偏樂觀）。
// DEV-WILD-a：野外特產的表（wild_data.js）照 index.html 排在 craft_fu.js 之後；規則（wild.js）排在最後。
// 環境變數 AUDIT_FULL=1 時改成照 index.html 全部載入（含 dyn*、route_heal）。只改載入清單，不動策略與統計。
// DEV-NODE：地點模板（sites_data.js、sites.js）照 index.html 排在 sick_data.js 之後；環境變數 AUDIT_NOSITES=1 時不載（＝沒有第一批新地點，SPEC-NODE 第 8 節第 1 項的對照組）。
// DEV-SEASON：季節表（season_data.js、season.js）排在 game.js 之前；環境變數 AUDIT_SEASON=0 時表回到只有既有三條規則（_debug.season(false) 同一個開關）
// DEV-BLACK：黑市的資料（black_data.js）排在 sites_data.js 與 sites.js 之間、規則（black.js）排在最後；環境變數 AUDIT_NOBLACK=1 時不載（對照組）
const SITES = process.env.AUDIT_NOSITES ? [] : ['sites_data.js', 'sites_hunt.js'].concat(process.env.AUDIT_NOBLACK ? [] : ['black_data.js', 'grave_data.js', 'dark_data.js'], ['region_zz.js', 'sites.js']); // DEV-HUNT：sites_hunt.js（獵棚、皮匠鋪別名）
const BLACK = process.env.AUDIT_NOBLACK || process.env.AUDIT_NOSITES ? [] : ['black.js', 'grave.js', 'dark.js', 'dark_hunt.js']; // DEV-DARK-a：暗路共用引擎（dark_data.js、dark.js）跟著黑市一起載（DEV-DARK-d：dark_hunt.js 跟在 dark.js 後）；DEV-GRAVE：盜墓（grave_data.js、grave.js）跟著黑市一起載
const FILES = process.env.AUDIT_FULL
  ? ['data.js', 'regions.js', 'law_data.js', 'route_data.js', 'dyn_data.js', 'evt_data.js', 'world_data.js', 'dyn_slots.js', 'world.js', 'lore.js', 'time.js', 'craft_data.js', 'craft_cook.js', 'craft_forge.js', 'craft_leather.js', 'craft_fu.js', 'wild_data.js', 'craft.js', 'sick_data.js', ...SITES, 'season_data.js', 'season.js', 'atb.js', 'game.js', 'law.js', 'sick.js', 'route.js', 'route_kiln.js', 'route_heal.js', 'route_forge.js', 'route_hunt.js', 'route_leather.js', 'dyn.js', 'dyn_events.js', 'dyn_town.js', 'evt.js', 'season_fest.js', ...BLACK, 'peddler.js', 'wild.js']
  : ['data.js', 'regions.js', 'law_data.js', 'route_data.js', 'world_data.js', 'world.js', 'lore.js', 'time.js', 'craft_data.js', 'craft_cook.js', 'craft_forge.js', 'craft_leather.js', 'craft_fu.js', 'wild_data.js', 'craft.js', 'sick_data.js', ...SITES, 'season_data.js', 'season.js', 'atb.js', 'game.js', 'law.js', 'sick.js', 'route.js', 'route_kiln.js', 'route_heal.js', 'route_forge.js', 'route_hunt.js', 'route_leather.js', ...BLACK, 'peddler.js', 'wild.js'];
// DEV-FAME-b：環境變數 AUDIT_FAME=1 時照 index.html 的位置多載人事（npc_names、npc_data、npc）與名聲（fame_data、fame），量作者名與作品身價
if (process.env.AUDIT_FAME) {
  FILES.splice(FILES.indexOf('law_data.js') + 1, 0, 'fame_data.js');
  FILES.splice(FILES.indexOf('atb.js'), 0, 'npc_names.js', 'npc_data.js');
  FILES.push('npc.js', 'fame.js');
}
// DEV-FAVOR-b：環境變數 AUDIT_FAVOR=1 時多載地方好感（favor_data、favor），量 Q5 聚落收留通緝第 2 檔（audit_surv.js 的 w2Grace）
if (process.env.AUDIT_FAVOR) {
  FILES.splice(FILES.indexOf('atb.js'), 0, 'favor_data.js');
  FILES.push('favor.js');
}
function load() {
  global.window = {};
  global.location = { search: '' };
  FILES.forEach((f) => { const p = path.join(JS, f); delete require.cache[require.resolve(p)]; require(p); });
  if (process.env.AUDIT_SEASON === '0') global.window.SHL_SEASON.set(false); // DEV-SEASON：對照組＝只有既有三條季節規則（SPEC-SEASON 12 第 1 項）
  if (process.env.AUDIT_FOOD) global.window.SHL_DATA.SEASON.REGION.default.PRICE.food = process.env.AUDIT_FOOD.split(',').map(Number); // DEV-SEASON-2：試糧的季節倍率（例 1.15,1,0.85,1.25），不改遊戲資料
  return global.window;
}
// 開一局：平民、指定種子
function fresh(seed) {
  const W = load(); const G = W.SHL;
  const _e = console.error; console.error = () => {};
  G.init({ seed, fresh: true, origin: 'drifter' });
  console.error = _e;
  return { W, G };
}
// 固定種子清單（可重現）：第 i 個＝(i×2654435761 + 1129) mod 2^32
function seeds(n, off) { const out = []; for (let i = 0; i < n; i++) out.push(((i + (off || 0)) * 2654435761 + 1129) >>> 0); return out; }

// 統計小工具
function pct(a, b) { return b ? Math.round((a / b) * 1000) / 10 : 0; }
function quant(arr, q) { if (!arr.length) return null; const s = arr.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * (s.length - 1) + 0.5))]; }
function mean(arr) { return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null; }
module.exports = { load, fresh, seeds, FILES, pct, quant, mean };
