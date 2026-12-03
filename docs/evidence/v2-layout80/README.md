# layout80 證據（PR #58；978a60e → 本輪 HEAD）

全部在雲端機器上用 SwiftShader 無頭 Chromium、1280×720 量測。截圖用 `?art=3e`，(A) 的基準圖除外。

## 產生方式
- `node tests/e2e-v2layout80.js`：本輪的驗收套件，涵蓋 (B)(C)(D)(E)(F)。
- `node tests/evidence-v2layout80-shots.js`：產生本目錄的截圖、`baseline.txt` 與 `patrol_trace.json`。
- `node tests/evidence-v2layout80.js <978a60e worktree>`：產生 `perf.txt` 與 `perf.json`。uLit 是另外量的，數字附在 `perf.txt` 末尾。
- 套件件數與 exit code 見 `tests.txt`。

## 檔案

### (A) 基準
- `baseline.txt`：逐像素比對的結果。
- `base_*.png` 與 `head_*.png`：10 張圖。條件是不帶 3e（`&art=3&fx=0`）的灰窯鎮，分 dawn、day、dusk、night、rain 五個時段，每段各拍一張基準、一張 HEAD。
- 新基準是 main 6b3a9a6 套上 e943e5d 的 js，這棵樹由 `tests/lib-base.js` 建出。
- 結果：**基準換了，差異只來自刪除，對照結果是 0 px**。HEAD 對新基準五個時段都是 0 px。HEAD 對 main 則有差異（2192–21188 px），差異就是說書人與乞兒被刪除的部分。

### (B) 新版面
- 全鎮：`town_day.png`、`town_dusk.png`、`town_night.png`。拍攝點在廣場 (39,40)。
- 稅卡：`toll_day.png`、`toll_night.png`。
- 7 棟建築的夜間影子：`night_shadow_{hy_market,H1,hy_smith,H6,kiln_1,kiln_3,forgeshed}.png`，時間 22:00。
- 巡邏：`patrol_1..4.png` 是 4 張連拍，每張相隔約 1.5 秒。`patrol_trace.json` 記錄 2 名巡邏員每 0.1 秒的位置與相位，最大速度 1.04 格／秒，巡邏標準速度是 0.92。

### (C) 採集帶
- `gather_day.png`、`gather_night.png`、`gather_night_gray.png`。灰階那張是整頁套 CSS `grayscale(1)` 拍的。

### (E) 鐵鋪室內
- `smith_interior.png`：遊戲內鏡頭拍的室內。
- `smith_preview_v2.2.png`：TA 的預覽圖，複製自 `docs/handoff/layout80/`。

### 效能
- `perf.txt` 與 `perf.json`。
