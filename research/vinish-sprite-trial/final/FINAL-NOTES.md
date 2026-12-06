# Vinish trial – Step 2 FINAL-NOTES（route B：Blender 渲染 → 2D 像素 sprite）

來源：TA/engineer 雲端 run1（PR #68 comment 7454806126，branch research/vinish-sprite-trial @59e27a2），唯讀抓到 `run1/`（= `cloud-run1/` 的完整版）。**沒有重渲、沒有 commit/push/comment。** 28 格 = 7 欄(stand, walk0..5) × 4 列(S,W,E,N)，40×56/格，整張 280×224，foot anchor (20,52)。

## 這步改了什麼
- **hair → 上色**：灰階層(13/55/90/127/168) 用 paper-doll v2 乘法 `out=min(255,round(C·g/127))`，C=`#4d2c1b`（暖深棕）。四階 `#21130c #371f13 #4d2c1b #663a24` + 描邊 `#0d0c0a`，每階距最近 H20 棕色 ≤ 8.8 RGB，且全部 R>G>B（無冷藍黑）。
- **臉重畫（face A / B 各 front + side_left + side_right）**，`faces/make_faces.py` v0.2：臉是相對 face anchor 的 offset，W、E 各自獨立畫（真渲染、非鏡像）；建置時用 face_window.png 裁切，臉像素**只會出現在 window 內**。側臉 = 眼睛放 anchor 列（距邊緣 2px 內縮，否則會黏進 1px 描邊）+ 嘴暗示；A 側眼為 1×2 直點，B 側為 2px 閉眼線 + 腮紅。
- **E 補膚色 patch（TA 決議：不重渲）**：E 背對 iso 太陽（光從螢幕左），皮膚落在暗階 `#865439`，又被髮緣描邊切碎。face layer 在 E 的 window 內、眼與嘴下方補 **中階 `#be7d5b`**（比 W 受光的 `#cd9476` 低一階，保留光向），每格 42–54 px，全在 window 內。**W 維持渲染結果。** 兩套臉共用同一 patch。
- 層序 body < face < hair_back < hair_front；N 不畫臉（face layer 為空）。
- `scripts/stamp_faces.py`：W 改為優先用自己的 side_left 圖（v0.1 是 E 鏡像）；`selftest_stamp.py` 用 force_mirror 測鏡像邏輯，全過。

## 交付（皆在 `final/`）
- `face_A/`、`face_B/`：`composite(.png/@8x/_bg@8x)`、`face_layer*`
- `shared/`：`body`、`hair_front_grey/hair_back_grey`、`hair_front_tinted/hair_back_tinted`（native / @8x / _bg@8x）、`frames.json`
- `blank_face_composite*`（無臉）
- `compare_H20_vs_vinish_stand@8x.png`（上 H20 手繪鐵匠，下 Vinish A(左4)/B(右4) stand 四向）
- `SELF-CHECK.md` / `self_check.json`（`scripts/self_check.py` 產生，全 PASS）

## Self-check 重點
| 項目 | 結果 |
|---|---|
| 調色盤 | body 18 色全屬 H20+NEW(#a1332e,#c99a4a)；face A 4 色、B 5 色皆 H20；composite 23 色 = H20 ∪ 4 髮階 |
| AA | 所有 sheet alpha 只有 0/255；@8x 為精確最近鄰 |
| cell 對齊 | 全部 280×224；無不透明像素碰 cell 邊界 |
| foot anchor | frames.json 28/28 = (20,52)；實際最低不透明列 S/N=51、W/E=52，各向 7 格恆定 |
| face 在 window 外 | 0 px（兩套 × 28 格；被 clip 的 art = 0） |
| face 被 hair 蓋住 | 0 px / 格（window 本就排除髮像素）。對照 v0.1 舊 stamp：S walk1/2/4/5 各 3 px 在髮下 |
| 眼睛不黏描邊 | A 84 眼像素、B 84，全部 4 鄰為膚色或臉（第一版 B 側臉有 7 個黏邊，已修） |
| N | face layer 0 px |

## 給報告的觀察
- **walk1≈walk2、walk4≈walk5**：實測差 0–4 px（S 2/2、W 0/0、E 0/2、N 4/4）；walk0≈walk3 也只差 0–5 px。→ 6 格走路只有 **3 個不同 pose**，加上 stand 才 4 種；動畫會像「卡頓三步」，不是真的 6 格。
- **裙子遮腿**：裙擺蓋到腳，walk2 最下 9 列只有 W 看得到 5 px 膚色（手/腳）；走路主要靠手臂擺 + 裙擺形狀，看不到腿的交替。
- **W 真渲染 vs E 鏡像**：逐欄差 [558,550,651,651,551,588,588] px（輪廓 XOR 95–148）≈ 600 px（單格約 600 的不透明像素）。→ 不能偷用鏡像省一列；也代表 W/E 要各自畫臉。
- **E 側臉先天劣勢**：E 的膚色新月只有 2–3 px 寬（眼列只有 x-3..0），即使補了中階 patch，E 側仍是 21 格裡最難讀的；1 眼 + 嘴暗示是極限。
- **hair 覆蓋**：兩側約 0.06（TA 數字）；以 window 構造方式，臉像素被髮蓋住 = 0。

## 「像不像手繪？」草擬裁決（誠實版）
**不像。可當管線證明，還不到手繪品質。** 對照 H20 鐵匠：輪廓與色塊乾淨、可用，但是 3D-toon 的味道（光滑藥丸形的軀幹、規則的色階帶、整顆髮型是一個平滑圓頂、手腳無像素級的細節修飾）；頭大身小的比例也和 H20 不同。唯一手放像素的是臉與描邊，而臉在側面只剩 1 眼 + 嘴；正面 A 清楚、B 在 1x 偏小（閉眼弧+短眉，可讀但擠）。腿被裙子遮住、walk 只有 3 個 pose。
結論：路線 B 能穩定產出「8 向、對齊、調色盤合規、可上色換髮」的底，**但要達到 H20 的手繪質感，仍需人工（或逐格）修像素**：髮型分區高光、手腳/裙擺描邊、側臉。若目標是「量產底圖 + 手修」，B 可行；若目標是「直接可用」，目前不行。

## 注意/限制
- 側臉眼睛在 anchor 列但內縮 2px（anchor 在輪廓邊上），非字面「眼在 anchor」。
- E patch 是繪製補丁（美術決策），不是渲染結果；若之後重渲，E patch 可移除。
- hair 色 `#4d2c1b` 是我選的暖深棕，換色只需改 `build_final.py` 的 `HAIR_C`。
