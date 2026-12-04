# data/stage1 的來源

以下檔案從 TA 交付原樣複製（分支 `assets/stage1-ta-2026-12-02`，路徑 `tools/stage1/`）。v2-pre2 起來源是 commit `f8d88ae16eb814354a1d88ac6a186d4fd0f0479c`（TA v2 handoff＋人物圖集）：`interior/*.json` 三檔換成 v1.5／v1.6（M 貨位 0.48／1.73、W2 `decal_anchor`），新加人物圖集；其餘檔在 d384f9c 與 f8d88ae 相同。只讀複製，不要在這裡改；TA 改了就重新複製。

| 這裡 | TA 原路徑 |
|---|---|
| huiyao-44x36-layout.json | layout/huiyao-44x36-layout.json |
| gd05-smith-interior.json | interior/gd05-smith-interior.json |
| goods-sizes.json | interior/goods-sizes.json |
| goods-placement.json | interior/goods-placement.json |
| furniture-parts.json | specs/furniture-parts.json |
| wall-light-multipliers.json | lighting/wall-light-multipliers.json |
| textures/S1-WALL-E-03_proc_32x32_N.png | textures/S1-WALL-E-03_proc_32x32_N.png |
| atlas/resident_atlas.json | atlas/resident_atlas.json |
| atlas/resident_atlas_rgba.png | atlas/resident_atlas_rgba.png |

v2 大關②（2026-12-02）另從 commit `277b8163bf0d8520ef1cbb0ddb85a4029eae3cd8`（同分支，只新增檔）原樣複製兩個檔；`?art=3e` 預設用它們，`&lay=44` 仍用上面 44×36 那一組：

| 這裡 | TA 原路徑 |
|---|---|
| tanyao-66x54-layout.json | layout/tanyao-66x54-layout.json |
| gd05-smith-interior-v2.json | interior/gd05-smith-interior-v2.json |
| tanyao-66x54-layout.md、.png；gd05-smith-interior-v2.md | 同上路徑的說明與預覽（只供人讀，執行期不讀） |

v2 大關② 第四輪（2026-12-03）`stage1-params.json` 改從 commit `9232eed7b4cb4a60911f6f65b287a9d76bb72eb4`（同分支，只新增檔）原樣複製 TA v1.2（新增 `figure_light_v2`；R3 的 impl 文字改成距離遮罩）。TA 是 add-only，所以 v1.2 放在新路徑；舊路徑 `params/stage1-params.json` 仍是 v1.1，不再用：

| 這裡 | TA 原路徑 |
|---|---|
| stage1-params.json | params/stage1-params-v1.2.json |

執行期：`js/stage3d_e3_sun.js` 的 CFG 從這份讀 uFigGain、亮圈 k、亮圈後製前色（只在 `?art=3e`）。

`forge-config.json` 不是 TA 的檔：是工程佔位設定（偷的成功率、罰則、字樣、音效事件名），見 PR #52。
執行期不讀 `contrast-results.json`（TA README：驗收報告）。

v2 大關② layout80（2026-12-03）從 commit `89beabd044ad7d1cdf70a4a1901aa19a348a909f`（同分支，add-only 快轉提交）原樣複製兩個檔；`?art=3e` 灰窯鎮預設改用 80×96，`&lay=44` 仍用 44×36：

| 這裡 | TA 原路徑 |
|---|---|
| town-v2-80x96.json（version 2.0.4，blob 059c124） | town-layout-v2/town-v2-80x96.json |
| interior-smith-v2.2.json（blob ba141e2） | town-layout-v2/interior-smith-v2.2.json |

參考資料（只供人讀，執行期不讀）放 `docs/handoff/layout80/`：HANDOFF-engineer.md、town-v2-validate.json、town-v2-80x96.png、interior-smith-dressing-12x10-v2.2.png、INTERIOR-DRESSING.md、ask-dev-gather.txt、loc-gd11-v0.1.md／.csv（同路徑原樣）。

v2 大關② layout80b（2026-12-03）從 commit `b0149326142acb7894f1935011a6941c20c13164`（同分支，add-only 快轉提交）原樣複製 AD 的鐵鋪 2D 裝飾定稿（`tools/stage1/smith-interior-2d/final/`）。放 `textures/`，因為鐵鋪室內現有貼圖（`S1-WALL-E-03_proc_32x32_N.png`）就在這裡。複製前後都用 `SHA256SUMS` 驗過：

| 這裡 | TA 原路徑（`tools/stage1/smith-interior-2d/final/`） |
|---|---|
| textures/smith_a1_tools_1.png、smith_a1_tools_2.png（44×13） | 同名 |
| textures/smith_a2_rack.png（39×16） | 同名 |
| textures/smith_a4_ledger_abacus.png（9×6） | 同名 |
| textures/smith_a5_plaque.png（30×13） | 同名 |
| textures/smith_a6_shovel.png（12×6） | 同名 |
| textures/smith_a7_t1_{bar_bundle,blade_blank,sword_blank}.png、smith_a7_t2_{同三件}.png | 同名 |

`SHA256SUMS` 與 12 張 `@4x.png`（給人看的放大版，遊戲不用）放 `docs/handoff/layout80b/smith-2d/`。CI：`tools/ci/stage1-data.sh` 的 TA5 段逐位元比對 24 檔。

v2 大關② layout80c（2026-12-03）從 commit `17c1023229d5e2fbe38f5cc0875cf39bfb4be489`（`tools/stage1/layout80c/`）與 `7e46b12047dc087faad906caaf7070ef5038e751`（`tools/stage1/layout80c/v2.2.1/`）複製（同分支，add-only 快轉提交；複製前後用兩處的 `SHA256SUMS` 驗過）：

| 這裡 | TA 原路徑 | 備註 |
|---|---|---|
| town-v2-80x96.json | layout80c/town-v2-80x96.json（v2.0.5） | 逐位元；v2.0.4 舊版複本移到 `docs/handoff/layout80/town-v2-80x96.json` |
| stage1-params.json | layout80c/stage1-params-v1.2.5.json（1.2.5） | 逐位元 |
| interior-smith-v2.2.json | layout80c/v2.2.1/interior-smith-v2.2.json（2.2.1） | **只改了兩個 mat**：`parts_new.display_2x3_v1／display_2x2_v1` 的 `dt_top` 由 `plank_light` 改 `plank_dark`（light-shadow-spec v1.11）；TA 原版放 `docs/handoff/layout80c/ref/`；v2.2.0 舊版複本 `docs/handoff/layout80/interior-smith-v2.2.json` |
| furniture-parts.json | （f8d88ae specs/furniture-parts.json） | **只改了一個 mat**：`parts.counter_v1` 的 `counter_top` 由 `plank_light` 改 `plank_dark`（v1.11）；TA 原版放 `docs/handoff/layout80c/ref/` |

CI：`tools/ci/stage1-data.sh` 的 TA6 段逐位元比對；改過 mat 的兩個檔用 `tools/ci/json-only-diff.py` 檢查跟 ref/ 只差列出的欄位。參考資料（執行期不讀）放 `docs/handoff/layout80c/`：HANDOFF-engineer.md、town-v2-validate.json、town-v2-paths.csv、town-v2-whistle18.csv、town-v2-80x96.png、t2_edge.json、light-shadow-spec-v1.11.md、INTERIOR-DRESSING.md（v2.2.1 版）、decor_light/（TA 的補丁與量測腳本）。

v2 大關② gdtown2（2026-12-03）從 commit `ae8a9ece8422431b8e101a4fa7dcb2f0ff4d666f`（`tools/stage1/gdtown2/`，同分支 add-only 快轉提交；複製前後用同目錄 `SHA256SUMS` 驗過）：

| 這裡 | TA 原路徑 | 備註 |
|---|---|---|
| town-v2-80x96.json | gdtown2/town-v2-80x96.json（v2.0.6） | 逐位元；v2.0.5 舊版複本移到 `docs/handoff/layout80c/ref/town-v2-80x96.json` |

CI：`tools/ci/stage1-data.sh` 的 TA8 段逐位元比對；TA6 段改比對 ref/ 的 v2.0.5 複本。參考資料（執行期不讀）放 `docs/handoff/gdtown2/`：HANDOFF-engineer.md、town-v2-validate.json、town-v2-paths.csv（48 列）、town-v2-80x96.png、SHA256SUMS。

v2 大關② tafix（2026-12-03，TA 19:02 定案）從 commit `37e6c3e8ea51a6166563673c4428b07bf44846e2`（`tools/stage1/tafix/`，同分支 add-only 快轉提交；複製前後用同目錄 `SHA256SUMS` 驗過）：

| 這裡 | TA 原路徑 | 備註 |
|---|---|---|
| town-v2-80x96.json | tafix/town-v2-80x96.json（v2.0.7） | 逐位元；v2.0.6 舊版複本移到 `docs/handoff/gdtown2/ref/town-v2-80x96.json` |
| stage1-params.json | tafix/stage1-params-v1.2.6.json（1.2.6） | 逐位元；1.2.5 舊版複本移到 `docs/handoff/layout80c/ref/stage1-params.json` |

CI：`tools/ci/stage1-data.sh` 的 TA9 段逐位元比對；TA6 段的 params、TA8 段的 v2.0.6 改比對 ref/ 複本。參考資料（執行期不讀）放 `docs/handoff/tafix/`：HANDOFF-engineer.md、town-v2-validate.json、town-v2-paths.csv、town-v2-80x96.png、stage1-params-v1.2.6.json、light-shadow-spec-v1.12.md、SHA256SUMS（其中 town-v2-80x96.json 那行對應 `data/stage1/town-v2-80x96.json`）。

tafix 3b（light-shadow-spec v1.12；TA 沒有更新這兩檔，工程師最小改動）：

| 這裡 | 跟 TA 原版（`docs/handoff/layout80c/ref/`）的差 |
|---|---|
| furniture-parts.json | 只多 `parts.counter_v1_dark`＝`counter_v1` 的複本、`counter_top` 用 `plank_dark`；共用 `counter_v1` 回到原版（`plank_light`） |
| interior-smith-v2.2.json | 展示台 `dt_top` 仍 `plank_dark`（v1.11）；櫃檯 C（`furniture[4].part`）改指向 `counter_v1_dark`。`gd05-smith-interior.json`／v2 維持 `counter_v1`（逐位元＝TA） |
