# num-shl-econ-anchor：假設、定義與做法

## 檢出與環境
- 三個提交各用 `git worktree add --detach` 檢出到暫存目錄：c38fd24、3048d48、6b3a9a6；二分另檢出 29fba04、6646a33、9b0eb68、e43101d、ea80eae、bdace7d（first-parent 上 c38fd24 之後到 3048d48 為止的每個合併點；c38fd24 本身在 a6bc301 的第二親代，a6bc301 與 c38fd24 的 js/ 相同）。沒有改寫歷史、沒有動 main。
- Node v22.23.5。每個提交都用**它自己的** `tools/audit_lib.js`（載入清單）與 `tools/audit_agent.js`（策略），不做任何修改；三個提交都有這兩個檔，沒有缺資料。
- 遊戲程式（js/）一律未改。下列「反事實」只在暫存目錄的**複本**裡改一行，用來分離原因，不是建議改法：
  - `lib13`：3048d48 的 js＋tools，但 `audit_lib.js` 換成 c38fd24 的版本（13 檔，不載 craft_cook／craft_forge）。
  - `9b0eb68lib15`：9b0eb68 的 js＋tools，但 `audit_lib.js` 換成 3048d48 的版本（15 檔）。
  - `floor0`：3048d48，`data.js` 的 `OUT_FLOOR: -2` 改回 0。
  - `nocap`：3048d48，`game.js` sellPrice 裡套 resaleCap 的那一行註解掉。
  - `noyecai`（3048d48、6b3a9a6）：`craft_cook.js` 的 `const SPAWNS = [{ id: 'cs_yecai', … }]` 改成 `[]`。
  - `sellnew`（3048d48、6b3a9a6）：`audit_agent.js` 的 `HERB_SELL` 多加 `ye_cai, mint, mush_stone, red_zhi`（策略會把這些賣給藥鋪）。
  - `bag6`（6b3a9a6）：`data.js` 粗布小包 `bag: 10` 改成 6。
- 計數包裝（`run_anchor.js`）：在 `G.gather`、`G.sell`、`G.travel` 外面包一層記數（採集次數與地點、採到的物品、賣出件數與金額、行路時間、行路前後銀兩差），原函式照樣呼叫、參數與回傳值不動；`dayMark` 也包一層，在 audit_agent 記 `spend30／income30` 的同一刻快照計數器。驗證：包裝後 c38fd24 的數字與 8-1 逐項相同、6b3a9a6 與 #60 逐項相同，所以包裝不影響行為。

## 種子與天數
- `audit_lib.seeds(200)`，第 i 個＝(i×2654435761＋1129) mod 2^32；腳本開頭逐一核對公式。
- 跑 61 天（與 #60 的 econ.js 相同），才有第 60 天結束的銀兩。8-1 原本是 120 天跑的，但前 30／60 天與跑多長無關（同種子同策略，逐位決定性）。
- 二分與部分機制量測只用前 40 種子、30／31 天（`bisect_town40.csv`、`trace_exit_town40.jsonl`），只用來找「哪個提交」「為什麼停」，總表一律是 200 種子。

## 指標定義
- **8-1 定義（audit_survive.js）**：「前 30 天收入／花費」＝有 `spend30` 的種子（活到第 31 天開頭）的平均；賣貨收入＝`income30` 裡所有 `sell_*` 合計。**日入(8-1)**＝賣貨收入 ÷30（944÷30＝31.5 的來源）。「第 30 天銀兩中位」＝`silverByDay[29]`（第 30 天**開始**時）取 `silverByDay.length ≥ 30` 的種子（含 30 天後才死的）。
- **#60 定義（sim/shop-econ/econ.js）**：**日入(全)**＝`income30` 全部（含 quest）÷30，取第 30 天前沒死的平均；**日淨中位**＝(silverByDay[30] − 60)÷30 的中位；第 30／60 天銀兩＝`silverByDay[30]`／`[60]`（該日**結束**）。
- **日淨均**＝(income30 合計 − spend30 合計)÷30 的平均（8-1 表格各欄相減的那個數）。
- **死30／死60**＝`deathDay ≤ 30／≤ 60` 的種子數。
- 「行路中銀兩減少」＝每次 `G.travel` 前後的銀兩差（只記減少），包含過路費與在 travel 內結算的事件；它不在 audit_agent 的 spend 裡。本次只量總數，沒有拆成過路費與事件。

## 重跑
```
# 檢出（任一暫存目錄）
git worktree add --detach $W/c38fd24 c38fd24   # 3048d48、6b3a9a6 同
# 一個提交 × 一個策略
node evidence/num-shl-econ-anchor/scripts/run_anchor.js $W/c38fd24 town 200 61 $RAW/c38fd24_town.json
# 總表
node evidence/num-shl-econ-anchor/scripts/summarize.js $RAW evidence/num-shl-econ-anchor/csv -
# 反事實：summarize.js $RAW csv <前綴> <標籤,…> [策略,…]（檔名＝<標籤>_<策略>.json）
```
每個「提交 × 策略」200 種子 61 天約 1–2.5 分鐘（4 核並行）。原始 JSON（每種子完整的 silverByDay、income、spend、計數器）沒有提交進 repo（太大）；`per_seed.csv` 留了每種子的關鍵欄位。

## 沒做的
- 沒有加灰窯 8 個新採集點（照指示只對舊錨）。
- 不規劃、兇名在 3048d48 去掉野菜後剩下的 2–3 兩／日差距（CRAFT2 的其他部分）沒有再拆；6b3a9a6 露宿派、不規劃的「行路中銀兩減少」約 36 兩沒有拆成過路費與事件。
