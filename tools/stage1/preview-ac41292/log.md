# shanhailu-v2-preview2：PR #58 ac41292 預覽部署＋實機驗證

- 時間：2026-12-03 18:08–18:20 UTC（= 2026-12-04 02:08–02:20 Asia/Taipei，UTC+8）
- 部署 sha：`ac41292fe054bba541e4e395fd98b5124aa2c2d4`（託管：raw.githack，網址含完整 sha，沒用分支名；沒試其他託管）
- 沒改遊戲程式、沒推 PR 分支、沒動 main／Pages／repo 設定。

## 預覽網址
- 預設：https://raw.githack.com/Shiroyashatw/shanhailu/ac41292fe054bba541e4e395fd98b5124aa2c2d4/index.html
- 3e：https://raw.githack.com/Shiroyashatw/shanhailu/ac41292fe054bba541e4e395fd98b5124aa2c2d4/index.html?art=3e
- 直接進鎮：https://raw.githack.com/Shiroyashatw/shanhailu/ac41292fe054bba541e4e395fd98b5124aa2c2d4/index.html?seed=7&fresh=1&origin=drifter&art=3e

第一次開仍有 githack「One more step → Open the page」中介頁（`0_githack_interstitial.png`）；腳本先點一次，把 `raw.githack.com:__Http-phish` cookie 帶進各情境。

## HEAD 確認
| | 開工（18:08 UTC） | 結束（18:18 UTC） |
|---|---|---|
| PR #58 `feat/v2-move-2026-12-02` | ac41292fe054bba541e4e395fd98b5124aa2c2d4 | ac41292fe054bba541e4e395fd98b5124aa2c2d4 |
| main | 6b3a9a6269ae516c0076908026ccc5170fb6d9e7 | 6b3a9a6269ae516c0076908026ccc5170fb6d9e7 |
| assets/stage1-ta-2026-12-02（推之前） | e28a8ff2b3c500a63faaa7ebfd78fc9fa9b452a0 | e28a8ff2b3c500a63faaa7ebfd78fc9fa9b452a0 |

## Content-Type（curl GET，`content-type_GET.tsv`）
| 檔 | HTTP | Content-Type |
|---|---|---|
| index.html | 200 | text/html; charset=utf-8 |
| css/style.css | 200 | text/css; charset=utf-8 |
| css/trade.css | 200 | text/css; charset=utf-8 |
| js/game.js | 200 | application/javascript; charset=utf-8 |
| js/ui_trade.js | 200 | application/javascript; charset=utf-8 |
| data/stage1/goods-sizes.json | 200 | application/json; charset=utf-8 |
| data/stage1/forge-config.json | 200 | application/json; charset=utf-8 |

githack 回的 index.html、js/ui_trade.js、js/game.js 位元組 sha256 與 `git show ac41292:<檔>` 相同。
瀏覽器實際載入（`abort_check.json`，直接進鎮＋開鐵鋪，跑 2 次）：html 200 text/html ×1、css 200 text/css ×13、js 200 application/javascript ×180–181、json 200 application/json ×10–11、png 301 ×14 → 200 image/png ×14。沒有 MIME 錯誤。

## 怎麼驗
- Playwright 1.63.0，headless Chromium 158.0.8127.36，viewport 1280×720，截圖全畫面 1280×720（deviceScaleFactor 1）。
- 腳本：`scripts/verify.js`（主跑，`result.json`）、`scripts/verify2.js`（補跑稅卡與成交後畫面，`result2.json`）、`scripts/abort2.js`（中止請求檢查，`abort_check.json`）。
- 用到的頁面掛鉤（照 tests/e2e-v2uict1.js、e2e-v2stoveC.js 的用法；沒改遊戲程式）：
  - `SHL_TIME._force({wx:'clear'})`＋改 `SHL.state.t` 到第 1 日 10:00、`S.loc='huiyao'`、`S.scene='town'`、`SHL._k.emit()`（店營業中：`SHL.isOpen('hy_smith')`=true、`isOpen('hy_market')`=true）
  - `SHL_LOCAL3D._move.teleport(c,r)`、`_move.goTo([[c,r]])`、`_move.pcCell()`
  - `SHL_LOCAL3D._shop.state()`（鐵鋪室內）、`SHL_LOCAL3D._camp.last`（灶台／藥爐到位）
  - `SHL.setOverlay(SHL.state.overlay)`（關面板，同 e2e-v2uict1 B11）
  - `SHL.setTab('hy_market')`、`SHL.shopRows()`、`SHL.buyPrice()`、`SHL.countItem()`、`SHL.shopStaff()`、`SHL_TRADE._t.basket()`
  - 實際點擊：`[data-testid=origin-drifter]`、`btn-name-random`、`btn-name-confirm`、鐵鋪門 `bld-hy_smith`、灶台框 `gdt-gd11:cookstove`／`gdt-gd11:medstove`（從 3 格外點，主角自己走過去）、`bp-card-shop`、`trade-good-8`、`trade-deal`

## 結果
| # | 項目 | 結果 | 記錄 | 截圖 |
|---|---|---|---|---|
| 1a | 預設網址 UI 開局（平民→隨機名→確定） | ✅ | scene=town、loc=huiyao（預設是 2D 鎮圖，無 3D，同前一輪） | `1a_ui_default_title.png`、`1a_ui_default_town.png` |
| 1b | `?art=3e` UI 開局 | ✅ | town／huiyao、SHL_LOCAL3D.on()=true、pcCell (72,86) | `1b_ui_art3e_title.png`、`1b_ui_art3e_town.png` |
| 1c | 直接進鎮網址 | ✅ | town／huiyao、3D on、pcCell (72,86) | `1c_direct_town.png` |
| 2 | 稅卡橫木 (74,85–87) → 世界地圖 | ✅ | 三列都試：teleport (73,y) → goTo([[74,y]])，y=85/86/87 都在 10 秒內 scene=map | `2_toll_r86_before.png`→`2_toll_r86_after.png`；`2_toll_r85_*`、`2_toll_r87_*` |
| 3 | 鐵鋪室內打開 | ✅（裝飾缺失＝已接受限制） | 點門 (876,153) → `_shop.state().open`=true；室內 2D 裝飾缺失，與前一輪同（PNG 301→raw.githubusercontent.com，WebGL Tainted canvases） | `3_smith_interior.png` |
| 4 | gd11 灶台：點框走到 (70,88) → 面板 | ✅ | 從 (73,88) 點框；`_camp.last`={id:gd11:cookstove, ok:true}、overlay=cook、pcCell (70,88)；`btn-leave`、`head-risk`、`site-toll/site-acts` 都不存在，中欄文字沒有「離開・地圖」「稅卡」；右欄地名「灰窯鎮」 | `4_cookstove_panel.png` |
| 5 | gd11 藥爐：點框走到 (68,92) → 面板 | ✅ | 從 (71,92) 點框；ok:true、overlay=furnace、pcCell (68,92)；同上，無離開・地圖、無稅卡標頭；右欄「灰窯鎮」 | `5_medstove_panel.png` |
| 6 | 關面板後主角回互動格、能再走一步 | ✅ | 灶台：關後 pcCell (70,88)、scene town → goTo (71,88) 後 pcCell (71,88)。藥爐：關後 (68,92) → (69,92)。都不是 (72,84) | `6_cookstove_closed.png`、`6_cookstove_step.png`、`6_medstove_closed.png`、`6_medstove_step.png` |
| 7 | UI-C T1 買賣視窗（`?art=3e`，天星分號，掌櫃甘渡岸） | ✅（見下方「觀察」） | 見下表 | `7a_shop_card.png`、`7b_trade_open.png`、`7c_trade_basket.png`、`7d_trade_done.png` |

第 2 項第一次嘗試（`2_toll_attempt1_*`）：teleport (72,86) 後 goTo([[73,86],[74,86]])，10 秒內仍在鎮上（scene=town）。改用前一輪的走法（從 (73,y) 走一格到 (74,y)）三列都成功。假設：goTo 傳多格路徑的語意不同（不是預期的逐格路徑），不是稅卡壞掉；沒有再追。

### 第 7 項數字
「買賣」卡文字：「秤 買賣 看貨、買、賣；行囊的東西可以拖到交易欄賣掉 貨架 26 樣」（`7a_shop_card.png`），點卡直接開買賣視窗（overlay=trade）。買乾餅（key bread，列 8，買價 3 兩）：

| | 銀兩 | 架上「剩」 | 行囊乾餅 | 籃（內部 `_t.basket()`） | 籃（畫面） |
|---|---|---|---|---|---|
| 開窗 | 60 | 10/10 | 2 | 空 | 0 樣、銀兩 60 → 60 |
| 放一件入籃 | 60 | 10/10（不預扣） | 2 | buy [{i:8,n:1}] | 1 樣、「買入 乾餅 1 … 3」、買入合計 3、應付 3、銀兩 60 → 57 |
| 按「成交」一次（沒有觸發「再按一次成交」，小額不需確認） | **57** | **9/10** | **3** | 空 | 見下方觀察 |

「剛才：買了 乾餅 ×1，花 3 兩」＝日誌最後一行。

### 觀察（不下結論，請派工者判斷）
- **成交後購物籃區沒有重畫**：成交後內部籃已清空（`_t.basket().buy`=[]），銀兩、剩、行囊都正確，但畫面上的購物籃區仍顯示「1 樣、買入 乾餅 1、應付 3、銀兩 57 → 54」，貨格上的籃數角標「1」也還在（`7d_trade_done.png`）。補跑（`verify2.js`、`result2.json` 的 7_trade_dom）：成交後 0.4 秒、3.4 秒、把滑鼠移開後都一樣；外部呼叫一次 `SHL._k.emit()` 後才變成「0 樣、57 → 57、應付 0」（`7e_trade_after_wait.png`、`7f_trade_after_mousemove.png`、`7g_trade_after_emit.png`）。
  假設：成交後的重畫早於清籃，或清籃沒有觸發重畫。tests/e2e-v2uict1.js B2 只斷言內部 `_t.basket()` 清空，沒查畫面。未驗：這時再按一次「成交」會發生什麼（沒有按，避免改變狀態判斷）。

## 主控台錯誤（全部 runs，verify.js＋verify2.js 共 12 個頁面）
- pageerror：0
- HTTP ≥400：0
- MIME 錯誤：0
- `THREE.WebGLState: SecurityError: … Tainted canvases may not be loaded.`：15 則（每個 3D 頁面 1 則；鐵鋪 5 則）—**前一輪已知**
- `THREE.WebGLState: SecurityError: … The image element contains cross-origin data, and may not be loaded.`：1 則（鐵鋪）—**前一輪已知**（前一輪 E_smith 也有 1 則）
- `requestfailed … .js net::ERR_ABORTED`：345 則（每頁 3–92 則）—**前一輪已知**；`abort_check.json`：被中止的 URL 每一個都另有一次 200 回應（2 次跑，各 45／18 則，沒有例外）
- `requestfailed … .json net::ERR_ABORTED`：3 則（3_smith：data/stage1/stage1-params.json、data/stage1/interior-smith-v2.2.json；2_toll_r85：interior-smith-v2.2.json）。前一輪只記到 js。`abort_check.json` 重跑鐵鋪兩次沒重現（json 0 則中止）。假設：同一種重複請求被中止；未驗這 3 則當次是否另有 200。
- `GL Driver Message … GPU stall due to ReadPixels`（warning）：8 則（headless 軟體 GL 的效能提示）
- 完整原文（含堆疊）：`result.json`、`result2.json` 各 run 的 `console` 欄。

Tainted canvases 首則堆疊：
```
THREE.WebGLState: SecurityError: Failed to execute 'texSubImage2D' on 'WebGL2RenderingContext': Tainted canvases may not be loaded.
    at Object.texSubImage2D (https://raw.githack.com/Shiroyashatw/shanhailu/ac41292fe054bba541e4e395fd98b5124aa2c2d4/js/vendor/three.min.js:6:335502)
    at Q (…/js/vendor/three.min.js:6:347113)
    at Gs.Y [as setTexture2D] (…/js/vendor/three.min.js:6:341168)
    at Qr.Rr [as setValue] (…/js/vendor/three.min.js:6:286013)
    at ss.upload (…/js/vendor/three.min.js:6:290233)
```
