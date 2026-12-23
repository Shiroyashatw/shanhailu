# 第 47 批共同規則：美術第三輪

照 `batch44_common.md`（做法、工作區、誰的檔誰改、介面規矩、內容紅線、回報）、`batch45_common.md`（只改畫、自查、測試、踩過的坑）、`batch46_common.md`（定案「可愛」：圓、亮、乾淨，一個特徵畫大，兇的也可愛地兇）。衝突時以這一份為準。

## 這一批不同的地方

1. **標準是第 46 批的成果**。開工前先看 `docs/specs/batch46/shots_6A`…`shots_6E` 裡的對照圖各兩三張：你畫的要跟它們像同一個遊戲。
2. **圖示要在小尺寸認得出來**。背包格、店、地上掉的東西都是 16×16 甚至縮到 8×8：輪廓先對，一眼分得出是哪一類（吃的、藥、兵器、材料），同類之間靠顏色與一個特徵分。不要畫細到縮小就糊。
3. **根目錄的 `js/`、`css/`、`audio/` 不能改**。舊版圖示（`SHL_ICONS`，在 `js/icons*.js`）要換，一律在 `v2/js/` 的新檔包一層蓋掉，做法照 `v2/js/icons_fix.js`。
4. **不改排版**。面板、格子、按鈕的位置與大小不變；`panels`、`hud`、`hud2`、`hint`、`icons`、`items`、`text` 這些測試量的是尺寸與對比，不能為了過測試改測試。
5. **字要看得清楚**。製作人說過訊息的字色要好讀：任何底色改動後，字與底的對比不能比現在低。
6. 可以直接用的工具：`art_land2.js` 的 `cc*`／`db*`、`art_prop2.js` 的 `dd*`、`art_elem.js` 的 `cd*`、`art_ground2.js` 的 `dc*`。
7. 這個工作階段沒有 GamRef 的工具：照常做，回報寫「沒對照過 GamRef」。不照任何現成遊戲的造型、配色畫。

## 自查

每一樣都要自己放大看過（Playwright 開 `file://` 的 `v2/index.html`，把圖排到大 canvas 上截圖，用 Read 看）。圖示另外要截「實際大小」的一張（背包格裡、店裡），確認縮小後還認得。舊的樣子動手前先收一份。

## 測試

`smoke panels hint hud hud2 lines heart items icons child reach town text keys keys3 look look2 looks plook face char soak live`，加各項說明點名的。先 `ls v2/tests`，沒有的略過並在回報寫明。
