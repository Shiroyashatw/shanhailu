# layout80b 證據（PR #58；97fc83c → 本輪 HEAD）

全部在雲端機器上用 SwiftShader 無頭 Chromium、1280×720 量測。除了基準圖，截圖都用 `?art=3e`。

## 產生方式
- `node tests/e2e-v2layout80b.js`：本輪的驗收套件。加 `SHL_EVID=1` 會另外寫出 `smith_sight_12x8.csv`、`smith_sight_faces.csv`、`decor_quads.json`、`patrol_seed7.json`。
- `bash tests/evidence-v2layout80b-arb.sh`：拿 numbers/num-shl-shop-econ2 @ 82cecad 的 `scripts/arb.js` 對本分支的 js 跑一次，產生 `arb_*.csv`、`arb_result.json`、`arb.log`、`arb_vs_num82cecad.txt`。
- `node tests/evidence-v2layout80b-shots.js`：產生基準、影子、俯瞰、instancing、鐵鋪截圖與偏差表。可以用 `SHOTS_ONLY=base|shadow|view|inst|smith` 只重跑其中一段。
- `node tests/evidence-v2layout80b.js <97fc83c worktree>`：產生 `perf.txt`、`perf.json`。量法照 layout80，另外加量鐵鋪室內。
- 各套件的件數與 exit code 見 `tests.txt`。

## 檔案
### (1) 鐵鋪視線
- `smith_sight_12x8.csv`：12 個站位 × 8 個貨位，每格有五種身手的整次被發現機率，三組數字並排：遊戲 `sight()` 套 §3A 公式算出的值、§3A.3 手算表、兩者的差（百分點）。最大差是 0.05 pp，沒有任何一格超過 1 pp。
- `smith_sight_faces.csv`：學徒朝四個方向時，各站位的 F 值。

### (2) 經濟
- `arb_enum.csv`：店 × 品項的完整列舉，共 2,272 組，其中獲利 >0 的有 0 組。
- `arb_cross_shop.csv`：跨店組合，只報告不修。
- `arb_vs_num82cecad.txt`：和 82cecad 的 CSV 交叉核對的結果。

### (3) 鐵鋪 2D 裝飾
- `smith_{day,night,closed}.png`：三張室內截圖，時刻分別是 10:00、19:30、20:30。19:30 的 phase 已經是 dusk。店 20:00 打烊，夜（20:00 起）本來就不營業，所以「夜」這張用打烊前最晚的時刻拍。
- `smith_vs_preview_*.png`：截圖與 TA 預覽圖並排。
- `smith_decor_dev.txt`：每片貼圖對預覽圖的位置與尺寸偏差，單位是 px。
- `decor_quads.json`：每片貼圖的四個頂點。

### (4) layout80 偏差
- 影子：`shadow_<棟>_<dawn|day|dusk|night>.png` 共 28 張。`shadow_gap.txt` 與 `shadow_gap.json` 是浮空間隙與漏光的量測數字，量法寫在檔頭。
- 全鎮俯瞰：`overview_{day,dusk,night}.png`。只在證據腳本裡暫時把正交鏡頭放大，遊戲沒有拉遠功能。
- instancing：`instancing.json`。
- `baseline.txt`：不帶 3e（`&art=3&fx=0`）時與新基準逐像素比對，5 個時段都是 0 px。

### (5) 補充
- `patrol_seed7.json`：種子 7 在 6 個時辰的巡邏量測，內容有人數、P、相位差、換圈次數、圈頭與圈尾的差、最大速度。

### 效能
- `perf.txt`、`perf.json`。
