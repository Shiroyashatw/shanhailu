# data/stage1 的來源

以下檔案從 TA 交付原樣複製（分支 `assets/stage1-ta-2026-12-02`，路徑 `tools/stage1/`）。v2-pre2 起來源是 commit `f8d88ae16eb814354a1d88ac6a186d4fd0f0479c`（TA v2 handoff＋人物圖集）：`interior/*.json` 三檔換成 v1.5／v1.6（M 貨位 0.48／1.73、W2 `decal_anchor`），新加人物圖集；其餘檔在 d384f9c 與 f8d88ae 相同。只讀複製，不要在這裡改；TA 改了就重新複製。

| 這裡 | TA 原路徑 |
|---|---|
| huiyao-44x36-layout.json | layout/huiyao-44x36-layout.json |
| gd05-smith-interior.json | interior/gd05-smith-interior.json |
| stage1-params.json | params/stage1-params.json |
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

`forge-config.json` 不是 TA 的檔：是工程佔位設定（偷的成功率、罰則、字樣、音效事件名），見 PR #52。
執行期不讀 `contrast-results.json`（TA README：驗收報告）。
