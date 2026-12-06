# Vinish billboard 放進 iso 場景＋WCAG 對比（T-69 第③步）

依據：Game Art Director 2026-12-06 17:12 交辦（T-69 第③步）

只量測、回報；sprite 與場景數值都沒動。

## 場景與做法
- 遊戲：`feat/v2-move-2026-12-02` @ `e8d47552b6c434158dfd41d7671939625ff89258`，用 `git archive` 唯讀解到研究分支以外的目錄，harness 用 `--root` 指向它。**沒有複製任何遊戲檔進研究分支**，遊戲原始碼沒改。
- 場景：灰窯鎮「石記鐵鋪」室內（`SHL.state.townTab='hy_smith'`，與 `tests/e2e-devart4.js` 相同的進屋方式）。斜視角底圖是 `img/iso/huiyao_<day|dusk>.png` 疊 `huiyao_in_smithy_<day|dusk>.png`。
- 立牌：`harness/overlay.js` 在遊戲人物畫布（`[data-testid=isostage] canvas`）上方疊一張同尺寸 canvas。位置用遊戲對外的測試介面 `SHL_ISO._t.mapXY`／`hAt` 與 `SHL_ISO.state().cam`；畫法抄 `js/ui_localiso.js` 的 `drawFig`（alpha≥128、×TINT、腳下影子）。原尺寸、整數座標、`imageSmoothingEnabled=false`、`image-rendering:pixelated`、deviceScaleFactor 1。沒有做深度遮擋：站位選在前方沒有東西擋的室內地板格，截圖目視確認過。
- 站位（格中心＝腳點）：Vinish (4.5, 20.5)、遊戲鐵匠立牌 (5.5, 19.5)、H20 立牌 (2.5, 19.5)。主角挪到 (4.5, 22.5)，避開水桶的描黃邊。三格都是 `SHL_ISO._t.free(room)` 為真的室內可走格。
- 時間：`SHL.state.t`＝當日 12:00（720）與 18:00（1080）。時段由 `js/time.js` `phaseOf` 判定：480–1019 分＝day，1020–1199 分＝dusk。網址：`?seed=1&origin=drifter&fresh=1&fx=0`。

## 角色
| id | 來源 | 尺寸／腳點 |
|---|---|---|
| vinish | `final/face_A/composite.png` S 列 stand（col 0） | 40×56，上方補 5 列透明列成 40×61；腳點 (20,52)→(20,57) |
| folk_smith | 遊戲 `img/iso/folk.png` 第 1 列（`np_shigan` 石敢，鐵匠模板）正面站 | 40×58，sx=foot−20、sy=foot−58（同 drawFig） |
| h20 | `final/compare_H20_vs_vinish_stand@8x.png` 上排第 1 格縮回 1×（8× 整數放大、純黑底，無損） | 40×55，腳點 (20,53)＝最低不透明列＋1 |

- 鐵鋪櫃台後面由遊戲自己畫的掌櫃，就是 `folk.png` 第 1 列：櫃台以上 30 列逐像素 100% 相符。他的下半身被櫃台擋住，量不到腳下地面，所以另外放一個同圖的立牌在地板上量。
- 原始 H20（`chibi-ai/trial-asf/smith_8dir_stand_sheet.png`）不在本 repo，遊戲內也沒有用它。這裡用比較圖還原的 1× 當參考，同框放著並用同樣方法量。

## 黃昏的角色處理（規格出處）
`js/ui_localiso.js:45`（e8d4755）的 `TINT = { day: [1,1,1], dusk: [1,0.86,0.74], night: [0.5,0.56,0.78] }`，由第 307–315 行的 `drawFig` 逐通道相乘套用（屋裡的夜晚改用 dusk）。這是**壓暗、偏暖的色調，不是提亮**；repo 的現行 iso 場景沒有其他黃昏人物提亮規格。`docs/handoff/tafix/light-shadow-spec-v1.12.md` 的 figure_light 是立體場景（art=3）那一套的規格，現在城鎮只用 iso，所以沒有採用。驗證：黃昏截圖裡遊戲自己畫的掌櫃，與 `folk.png×TINT.dusk` 逐像素 100% 相符（見 `contrast.json` 的 `ingame_shopkeeper_tint_check`），harness 的套法與遊戲相同。

## 量法（`measure_contrast.py` → `contrast.json`）
- 角色像素：`<ph>_full.png` 上立牌不透明的位置。主數字只取身體內部，排除 4 鄰有透明的最外一圈，也就是不含描邊；另報含描邊的全部不透明像素。截圖像素與 sprite×TINT 逐點比對結果是 100% 相符。
- 地面像素：`<ph>_clean.png`（同一時間、同一鏡頭，沒有立牌也沒有立牌影子）上腳點那一格的整個地面菱形。中心是腳點，條件 |dx|/32+|dy|/16≤1，64×32 px。用的是整幀截圖像素，不是遊戲設定色。
- 代表色：逐像素算相對亮度 L 後取中位數（主數字）。另報平均線性 RGB 換算的 L。
- 公式（WCAG 2.x）：c=v/255；c≤0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4；L=0.2126R+0.7152G+0.0722B；對比＝(L亮+0.05)/(L暗+0.05)。

## 重跑
```
git archive e8d47552b6c434158dfd41d7671939625ff89258 | tar -x -C <game>
python3 -I research/vinish-sprite-trial/evidence/billboard/prep_sprites.py
node research/vinish-sprite-trial/evidence/billboard/harness/run.js --root <game>
python3 -I research/vinish-sprite-trial/evidence/billboard/measure_contrast.py --root <game>
```

## 檔案
- `shots/day_full.png`、`shots/dusk_full.png`：交付截圖，1280×720。
- `shots/*_clean.png`：沒有立牌的版本，量地面用。
- `shots/*_crop@4x.png`：裁切放大，最近鄰 ×4，頁面框 (590,330)–(780,500)。
- `shots/placement_*.json`：遊戲狀態與立牌位置。`shots/run.log`：harness 執行紀錄。
- `contrast.json`：量測結果。`measure.log`：量測輸出。
- `assets/`：立牌 1× PNG 與 `sprites.json`，由 `prep_sprites.py` 產生。
