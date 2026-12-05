# gdtown 證據（PR #58，起點 0392f18）

製作人 2026-12-03 15:04（gd11／gd12 互動搬進 80×96 灰窯鎮）、layout80b 延後項 8（營地件 3D）、數值 2026-12-03 16:23（鐵鋪可偷站位照 JSON pick_cells）。

| 檔 | 內容 | 產生方式 |
|---|---|---|
| `wild_vs_town.txt`／`.json` | 19 個動作 × 種子 1–12：荒野 vs 鎮內入口的日誌、整份狀態差、`S.rng` 取值序列 | `node tests/e2e-v2gdtown.js`（`tests/lib-gdtown.js`） |
| `town_<互動 id>_1before／2menu／3after／4closed.png` | 鎮上每個互動：走到 JSON 互動格、觸發前、選單（火塘）、觸發後；小攤／通鋪的 4closed＝關掉面板回到鎮上（id 裡的 `:` 換成 `-`） | `SHL_EVID=1 node tests/e2e-v2gdtown.js` |
| `3d_<地點>_<件>_day／night.png` | 8 件營地 3D 件（gd12／gd11 × 火塘、柴、翻找處、舊獸跡）日 10:00／夜 22:00 | 同上 |
| `smith_pick_cells.csv` | 鐵鋪每個可站格 × 8 貨位：1＝可偷站位（遊戲 `Sh.pick`；照 JSON pick_cells，N1／N2 例外見 PR） | 同上 |
| `perf.txt`／`perf.json` | 主街 3 次、五區（含兩處營地）、鐵鋪室內：HEAD vs 0392f18 | `node tests/evidence-v2gdtown.js <0392f18 的 worktree>` |
| `baseline.txt` | 不帶 3e（`&art=3&fx=0`）灰窯 1280×720 五個時刻對現行基準的像素差 | `SHOTS_ONLY=base SHOTS_OUT=docs/evidence/v2-gdtown node tests/evidence-v2layout80b-shots.js` |
| `tests.txt` | 全部套件循序跑的逐支結果 | 逐支 `node tests/…`，不並行 |

量測環境：雲端機器、SwiftShader 無頭 Chromium、1280×720。
