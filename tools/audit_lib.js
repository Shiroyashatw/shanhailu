/* 《山海錄》數值抽查 1129：共用載入器與玩家驅動
 * 不開瀏覽器，直接在 Node 裡照 index.html 的順序載入遊戲邏輯（不載 UI、圖示、場景），
 * 得到與頁面裡同一份 window.SHL（game.js）、SHL_LAW、SHL_ROUTE。沒有 localStorage，存檔一律被 try/catch 吞掉。
 * 每次 fresh() 都重新 require（清快取），確保種子之間沒有殘留狀態（time.js 的 memo、game.js 的閉包變數）。
 * 與瀏覽器版的一致性用 tools/audit_crosscheck.js 對照（同種子同策略，頁面裡跑出相同結果）。
 */
'use strict';
const path = require('path');
const JS = path.join(__dirname, '../js');
const FILES = ['data.js', 'law_data.js', 'route_data.js', 'world_data.js', 'world.js', 'lore.js', 'time.js', 'craft_data.js', 'craft.js', 'game.js', 'law.js', 'route.js', 'route_kiln.js'];
function load() {
  global.window = {};
  global.location = { search: '' };
  FILES.forEach((f) => { const p = path.join(JS, f); delete require.cache[require.resolve(p)]; require(p); });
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
