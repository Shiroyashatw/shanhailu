# 第 1 段 TA 交接：工程師先看這份

2026-12-02 17:50（台北）｜3D 技術美術。範圍照 e3-slice-spec.md「第 1 段重估」，室內只做石記鐵鋪 GD-05。mumi 16:45 放行；steering 16:48、16:50 也已納入。
**沒有做的：** 沒寫遊戲 js、沒進 repo、沒開遊戲網頁、沒在本機跑 Blender（只跑了 `py_compile`，另外用假的 bpy 走過一次邏輯）。著色器只有參數規格。

## 檔案
| 檔 | 內容 |
|---|---|
| `params/stage1-params.json`／`.md` | 鏡頭、跟隨、夾邊、立牌、後製 4 道、夜間三級、主光、陰影 4 條、視野格、尺寸、效能預算 |
| `layout/huiyao-44x36-layout.json`／`.md` | 44×36 全鎮：13 棟、台地、石階、街、道具、柵、燈、高度表、佔格表、night_lit、夾邊、12 個驗收鏡位 |
| `interior/gd05-smith-interior.json`／`.md` | 石記鐵鋪室內，定案到格：家具（含高度）、門、窗、人、燈、10 件貨、每格 lit、視線測試格的期望值 |
| `interior-light-door-table.md` | 給數值設計師：每格 lit、光源、門寬和三態、公式 v0.2 缺的欄位 |
| `specs/furniture-parts.md` | 6 個家具零件：尺寸、三角形上限、佔格、擋視等級、材質 |
| `specs/goods-display-spec.md` | 貨品陳列規則與實測 |
| `specs/light-shadow-spec.md` | 爐火三級、陰影 4 條、對比計算結果、抖色 |
| `contrast-results.json` | 視野格外框對比的全部數字 |
| `questions-and-conflicts.md` | 要數值、UIUX、AD 回答的問題，以及和草稿的衝突 |
| `blender/shl_geom.py` | 純 Python 幾何、UV（PPU 16）、色票；本機可以自測 |
| `blender/build_stage1.py` | bpy 腳本：零件、全鎮白模、鐵鋪室內的 glb，加上預覽圖 |
| `tools/*.py` | 產生上面這些 JSON／md 的腳本（`make_layout`、`make_interior`、`make_params`、`make_layout_md`、`make_docs_tables`、`contrast_calc`） |

## 指令
本機（Python 3，不用 Blender）：
```
cd /workspace/shanhailu_gridmap_eval/stage1
python3 tools/make_layout.py && python3 tools/make_layout_md.py
python3 tools/make_interior.py && python3 tools/make_docs_tables.py   # 表格片段寫到 interior/_tables.md
python3 tools/make_params.py && python3 tools/contrast_calc.py
python3 blender/shl_geom.py                                            # 零件三角形與 UV 自測
python3 -m py_compile blender/*.py tools/*.py
```
雲端（Blender 3.6–4.x，背景模式，在 `stage1/blender/` 底下跑）：
```
blender -b --factory-startup -P build_stage1.py -- --what all      --out ../out_blender
blender -b --factory-startup -P build_stage1.py -- --what parts    --out ../out_blender
blender -b --factory-startup -P build_stage1.py -- --what town     --out ../out_blender [--overview-px 2400]
blender -b --factory-startup -P build_stage1.py -- --what interior --out ../out_blender [--engine CYCLES]
```
- 輸出：`parts/*.glb`（6 個）、`town_whitebox_44x36.glb`、`gd05_smith_interior.glb`、`build_report.json`（三角形數），以及 `previews/` 底下的圖：
  - `town_44x36_overview.png`
  - `town_Vxx_lowres.png`／`_x3.png`
  - `gd05_V04`／`V05`
- 預設用 Workbench 算圖（最快、不需要 GPU）。Workbench 跑不了的話，加 `--engine CYCLES`（CPU、16 sample）。
- `out_blender` 這個名字可以留著，不在會被清掉的名單裡。

## 先做什麼、後做什麼
1. **鏡頭與後製**（params §1、§2、§5）：正交、265×173 ×3、死區和夾邊、吸像素、後製從 7 道減到 4 道、修上緣黑線。用 `renderer.info` 把 call 分類。
2. **載入 layout JSON**：高度表、佔格表、13 棟外殼（跨棟同材質合併）、門三態、立牌轉向（YXZ）。
3. **石記鐵鋪**：載入室內 JSON 和 `gd05_smith_interior.glb`（或照 JSON 程式化建）；掀頂 (c)；其他棟淡出 (b)；alpha 低於 0.5 時點擊穿透。
4. **光**：主光固定、陰影圖靜態；44×36 DataTexture（R 放 lit、G 放陰影下限）；陰影 4 條；夜間格邊抖色。
5. **貨品與點擊**：10 件貨、點擊順序、和人物框重疊時怎麼處理（等 Q-U7 回覆）。
6. **視野格**（後製之後、雙色框）。顏色先用佔位，等 UIUX 和 AD 確認。
7. **之後（等回覆再做）：** Q-N1～N12 會改判定參數；Q-A1 是窗的美術；B 型大門寬（Q-U2）放到第 2 段。

## 驗收（每項要截圖，鏡位照 `camera_shots`）
| # | 項目 | 標準 |
|---|---|---|
| 1 | 鏡頭 | 格在螢幕上 64×32（±1 px）；立牌 48×72 一比一；捲動時沒有閃爍。V08、V11 看不到地皮邊 |
| 2 | 效能 | 真顯卡平均 ≥60；沒顯卡平均 ≥30、最低 ≥20；call ≤150；三角形 ≤30k；貼圖 ≤20 MB；鐵鋪室內 ≤12 call |
| 3 | 三級光 | V04 同一個畫面有 lit 1.0／0.5／0，各格對得上 `interior.lit_map.night_closed` |
| 4 | 陰影 | V03、V09：門前格和外一格亮度 ≥85%；最暗的影 ≥70%；影長 ≤3 格；東門有亮邊；夜裡有門縫光 |
| 5 | 對比 | 視野格外框在影中地面上 ≥3:1（量低解析截圖；目標值見 `contrast-results.json`） |
| 6 | 貨品 | V05：10 件長邊 ≥24 px；點擊框 ≥32 且不重疊；門三態下都沒有被遮住 |
| 7 | 視線 | `interior.sight_tests` 共 10 格 × 7 種目擊者。引擎算出來的全擋／半擋／看得到要和表一致，F 誤差 0 |
| 8 | 掀頂 | 踏進門格起 0.25 s 掀頂；H6 只淡到 0.32；屋頂陰影不會在進出時重算 |
| 9 | 走路 | 13 個門前格從鎮口都走得到；鐵鋪 12 個可站格都走得到 |

## 卡住的地方
- **Blender 圖：** 本機不准跑，所以還沒有實際的 glb 和預覽圖，要在雲端跑上面的指令。
- **FPS 與 call：** 都是估值，沒有真顯卡實測。
- **判定參數：** 數值設計師回覆 N1～N12 前，判定照目前的做法跑；回覆後只要改 JSON 重跑腳本。

## 變更紀錄
- 2026-12-02 17:50 v1.0 初版。
