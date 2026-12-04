# tafix 證據（PR #58；TA 2026-12-03 19:02 定案）

依據：town-v2-80x96.json v2.0.7、HANDOFF-engineer.md §0-layout80c、stage1-params 1.2.6、light-shadow-spec v1.12（TA 37e6c3e `tools/stage1/tafix/`，複本在 `docs/handoff/tafix/`）。起點 1f004d4。

| 檔 | 怎麼產生 | 內容 |
|---|---|---|
| `tests.txt` | 全部套件循序跑 | 逐支件數、已知／不穩定失敗另列 |
| `perf.txt`／`perf.json` | `node tests/evidence-v2tafix-perf.js <1f004d4 worktree>` | 主街、分區（含 T2 南緣）、鐵鋪室內（programs）對 1f004d4 |
| `baseline.txt` | `SHOTS_ONLY=base SHOTS_OUT=docs/evidence/v2-tafix node tests/evidence-v2layout80b-shots.js` | 不帶 3e 五個時刻對現行基準 0 px |
| `town-v2.0.6-to-2.0.7-diff.txt` | jd 葉節點比對 | 只多欄位；paths.csv 逐位元相同 |
| `params-1.2.5-to-1.2.6-diff.txt` | 同上 | 新增 performance.shader_programs*、table_top_slot 文字；遊戲不讀 |
| `furniture-interior-diff.txt` | git diff 1f004d4→HEAD＋對 TA 原版 | 3b 的完整 diff |
| `tafix_out.json`、截圖 | `SHL_EVID=1 node tests/e2e-v2tafix.js` | 下面兩節 |

## 1. T2 西、北坡邊
- `t2_slope_{day,night}.png`：站 (9,45)、10:00／22:00（同 layout80c `t2_edge_*`）。
- `t2_slope_*_json.png`：疊上 JSON slopes 的面（洋紅）與西南角 (−35,0,−4)（青圈）；輔助線只在腳本裡畫。
- `t2_slope_*_diff.png`：同一凍結畫面，坡邊有／沒有（drawRange 只畫前 158 個三角形）的差，紅色＝坡邊畫上去的 px：日、夜各 108 px，在西南角與東北角近 E_n 一小條。
- `t2_slope_*_sw_x4.png`／`*_sw_noslope_x4.png`：西南角 4× 放大，有坡邊／沒坡邊（＝layout80c 的狀態）對照。
- mesh：T2_edge 仍 1 個、158→166 三角形；T2 南緣站定 57 call（不變）、15,936→15,944 三角形（+8）。

## 3b. 櫃檯
- `lay44_smith_{head,1de5e6b,1f004d4}.png`：`?art=3e&lay=44`、10:00、直接放進鐵鋪（gd05）。凍結時鐘、固定亂數、蓋掉 UI 標記，同一棵樹兩次 0 px。
- `lay44_counter_head_vs_1de5e6b_diff.png`：HEAD 對 1de5e6b（layout80c 改共用櫃檯之前）**整頁 0 px**。
- `lay44_counter_head_vs_1f004d4_diff.png`：HEAD 對 1f004d4（暗台面）531 px，全在櫃檯 C 投影框 [684,236,735,296] 內。
- `smith80_head.png`、`smith80_head_vs_1f004d4_diff.png`：80×96 鐵鋪（人物藏起），HEAD 對 1f004d4 0 px＝台面仍 plank_dark，layout80c `smith_decor_dev.txt` 的對比數字（A4 3.766、A7 最低 3.202，門檻 3.0）不變。
- **main 沒有 3e 室內**（6b3a9a6 沒有 `js/stage3d_e3_shop.js`、`furniture-parts.json`），沒辦法直接跟 main 比；改跟 1de5e6b 比（furniture-parts 與 TA 原版逐位元相同的最後一版）。

## 3a. programs
鐵鋪室內整幀（含鎮上）`renderer.info.programs.length`＝54（1f004d4 也是 54），上限 64；欄杆 castShadow 開。
