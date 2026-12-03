# layout80c 證據（PR #58；起點 1de5e6b）

依據：town-v2-80x96.json v2.0.5、HANDOFF-engineer.md §00／§0、interior-smith-v2.2.json v2.2.1（INTERIOR-DRESSING.md §0）、light-shadow-spec v1.11、stage1-params 1.2.5（figure_light_v2.decor_unlit）、decor-unlit-v1.11.diff、AD 修正兩項、製作人／數值設計師 2026-12-03 17:3x 的 pick_cells 補充。原檔複本在 `docs/handoff/layout80c/`。

環境：雲端 SwiftShader 無頭 Chromium、1280×720；畫布 796×520 在頁面 (253,7)、RT.low 265×173、DIV 3。

## 怎麼重產
| 檔 | 指令 |
|---|---|
| 截圖、`layout80c_out.json`、`info.json`、`decor_measure.json` | `SHL_EVID=1 node tests/e2e-v2layout80c.js`（裡面呼叫 `python3 tests/evidence-v2layout80c-decor.py`） |
| `baseline.txt` | `SHOTS_ONLY=base SHOTS_OUT=docs/evidence/v2-layout80c node tests/evidence-v2layout80b-shots.js` |
| `perf.txt`、`perf.json` | `git worktree add --detach <dir> 1de5e6b && node tests/evidence-v2layout80c-perf.js <dir>` |
| `smith_decor_dev.txt` 上半（layout80b 格式） | `SHOTS_ONLY=smith SHOTS_OUT=<暫存> node tests/evidence-v2layout80b-shots.js`，只取 smith_decor_dev.txt（同名截圖以本資料夾 e2e-v2layout80c 拍的為準）；下半由 `decor_measure.json`／`layout80c_out.json` 整理 |
| `tests.txt` | 全部套件循序一次一支（清單見檔內） |

## 清單
- `README.md`（本檔）、`tests.txt`、`perf.txt`／`perf.json`、`baseline.txt`
- 1a：`town-v2.0.4-to-2.0.5-diff.txt`（逐值差異：version、generated、basis 加一行、terraces[T2].edge_treatment）；paths.csv 46 列重算、可走 6161、環線 184 見 `tests.txt` 的 v2layout80c 段與 `layout80c_out.json` 的 `paths`
- 1b：`t2_edge_day.png`、`t2_edge_night.png`（主角站 (9,45)）、`*_json.png`（疊 JSON from_world／to_world 標記：洋紅＝欄杆底／頂、青＝東中段 r40–42 不設欄杆）、`*_diff.png`（拿掉欄杆 mesh 再拍一張，變了的 px 塗紅）、`*_x4.png`／`*_diff_x4.png`（4× 放大）；`layout80c_out.json` 的 `t2`（每根柱心、橫木中心與尺寸）
- 1c：`pick_cells_compare.txt`（v2.2.0／1de5e6b 遊戲實際／v2.2.1＝HEAD／規則 四欄）；`layout80c_out.json` 的 `pick`、`doorPath`
- 2：`smith_day.png`（10:00）、`smith_night.png`（19:30 營業）、`smith_closed.png`（20:30）、`smith_day_nodecor.png`、`smith_night_nodecor.png`、`smith_closed_nodecor.png`、`smith_north_day.png`／`smith_north_night.png`（主角 (68,41)）＋各自 `_nodecor`；`decor_measure.json`（對比、色數、ΔE、texel）、`info.json`（每張截圖的畫布、各片畫面四角）；`smith_decor_dev.txt`
- A6 現況（本輪不改）：`a6_<貨位>_x4.png`（C1、N1-a／b／c、N2-a／b、W1-a、W2 各一張，4× 放大）
- 3：`a7_tables_day.png`、`a7_T1_day_x4.png`、`a7_T2_day_x4.png`；`A1_day0_smith_a1_tools_1.png`、`A1_day1_smith_a1_tools_2.png`

截圖前關掉：互動高亮、對話泡、地名牌、行走提示（e2e-v2layout80c.js 的 CLEAN 樣式）；鐵鋪學徒往南移 3 格離開 A1 前方。
