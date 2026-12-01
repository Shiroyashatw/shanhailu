/* 測試共用：立體場景（?art=3）的每幀計時（DEV-ART3-f 統一量法）。
 * 無頭瀏覽器是軟體算圖、常有別的測試同時在跑，單幀偶爾跳到 50／67／83ms（60Hz 的整數倍）；所以不看最長的一幀，改看：
 *   中位數 ≤50ms，而且超過 100ms 的幀不超過 5%。 */
'use strict';
function frameOk(fr) {
  const s = fr.slice().sort((a, b) => a - b), n = s.length, med = n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : Infinity, slow = fr.filter((x) => x > 100).length;
  return { ok: n > 0 && med <= 50 && slow <= n * 0.05, med: Math.round(med), slow, n, max: n ? Math.round(s[n - 1]) : 0 };
}
// 寫在檢查項目上的一段字：「中位數 Nms、>100ms 有 k/n 幀」
const frameTxt = (f) => '中位數 ' + f.med + 'ms、>100ms ' + f.slow + '/' + f.n + ' 幀、最長 ' + f.max + 'ms';
module.exports = { frameOk, frameTxt };
