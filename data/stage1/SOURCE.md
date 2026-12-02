# data/stage1 的來源

以下檔案從 TA 交付 v2.1 原樣複製（分支 `assets/stage1-ta-2026-12-02`，commit `d384f9c76091fff9eb13c9bb5c26a2abdfad4e7a`，路徑 `tools/stage1/`）。只讀複製，不要在這裡改；TA 改了就重新複製。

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

`forge-config.json` 不是 TA 的檔：是工程佔位設定（偷的成功率、罰則、字樣、音效事件名），見 PR #52。
執行期不讀 `contrast-results.json`（TA README：驗收報告）。
