# v2 大關② redoA2 證據（27582ab → 本輪 HEAD）

雲端 headless Chromium、SwiftShader、1280×720。截圖除 (a) 外都帶 `?art=3e`。
新套件 `tests/e2e-v2redoA2.js`（`--shots` 另存截圖與 json）。套件數量與 exit code 見 `tests.txt`，效能見 `perf.txt`。

## (a) 不帶 3e 灰窯鎮 vs main：差異遮罩（`a_mask/`，`tests/evidence-v2redoA2-mask.js` 抓圖、`tests/evidence-v2redoA2-mask.py` 出遮罩）
- 三個版本：`*_main.png`＝main 6b3a9a6；`*_head.png`＝本 HEAD；`*_mainminus.png`＝main 套上刪除提交 e943e5d 的 js（不含 66×54 專用的 e3_hint／e3_town），即「main 扣掉被移除的 NPC」。
- 五個比較：白天整頁／畫布、夜裡整頁／畫布（stage0cam、stage1b1 失敗的就是這幾張）、huiyao 區塊預覽。
- 區域（`regions.json`，在 main 的頁面裡算）：
  - 立牌：被移除者（說書人、乞兒、聽書一圈 6 人、板凳）的 3D 外框 8 角投影到畫布，取外接矩形，對齊 2 px（場景畫在 1/2 解析度）。
  - 腳影：W.blobs 裡距離 ≤0.3 單位的圓影；群眾的 G.blob；castShadow 物件沿太陽方向投到地面的範圍。
  - 名牌：DOM 名牌的 getBoundingClientRect。
  - 泡泡：W.fkBub 裡說話者是被移除者的泡泡（說話者位置 x−0.3、z＋top·sin(tl)）。
- 遮罩圖 `*_mask.png`：白＝有差且在區域內，紅＝有差在區域外；綠框＝3D 區域，藍框＝名牌，黃框＝外擴 50 px（後製模糊／泛光最遠擴散，只用來分類）。逐塊 bbox 在 `bbox.json`，統計在 `report.txt`。
- 結果：**證明不成立**。白天外擴後仍有 81 px／17 塊、夜裡 1615 px／8 塊在區域外，全部落在留下來的背景人身上（窯工 carry／side／squat／pole、稅卡兵、騾子）。huiyao 區塊預覽 0 px 在外。
- 原因（已驗）：群眾立牌依清單順序打包成一張 atlas；刪掉 6 個聽書的人，atlas 排法改變，留下的人在 texel 邊界的最近點取樣翻了幾個像素，再被後製擴散。實驗：把 6 個聽書的人以隱藏方式留在清單裡，區域外的差全部消失。
- HEAD vs mainminus：五個比較都是 **0 px**（e2e-v2redoA2 (a) 兩項）。差異全來自刪除提交本身，沒有別的改動混進來。
- 照交辦第 3 點：沒有更新 stage0cam／stage1b1 的期望，交製作人決定（見 PR 留言）。

## (b) 建築命中框＝門矩形＋L2
- `b_hitbox_before_27582ab.png`／`b_hitbox_after.png`：同一格 (53,39) 鐵鋪門前、白天 10:00；紅框＝`.bld` 命中框（`b_hitbox_*.json` 有數值）。修前 569×447（整棟前半盒），修後 32×97（門）。
- `b_L2_night_smith_after.png`：20:10 打烊、站門前，E 目標框＝門框線（對照 m10_closed_door）。
- `b_L2_V10_dusk_shrine_after.png`：黃昏神廟門前 (18,32)（對照 V10_dusk_tintc）。
- `b_L2_hover_smith_after.png`：hover 鐵鋪門＝門框＋門檻線。

## (c) 推開路人（A5）
- `c_street_1..8.png`：白天 10:00 沿主街第 27 列從 8 走到 53（45 格），每段一張。
- `c_tracks.json`：6 個測試路人那趟、守衛那兩趟、真街那趟的逐幀軌跡（時間 ms、x、z）與每 40 ms 路人位置。

## (d) 暫掛老礦工
- `d_scan.json`：搬過去的 8 句原文、c_geo 取得紀錄、一文錢傳聞紀錄、閒話／傳聞／見聞錄提供者掃描結果。
