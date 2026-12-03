# shanhailu-v2-preview：PR #58 @ 0da2e00 預覽與實機驗證

- 時間：2026-12-03 15:07–15:30 UTC（＝2026-12-03 23:07–23:30 Asia/Taipei）。Playwright 主要一輪 15:17:15Z–15:20:37Z
- 部署的 sha：`0da2e00ecd6a24ff74b175a8502b37376bdf3c9d`（完整 sha 寫在網址裡，不用分支名）
- 預覽網址（raw.githack，固定 sha）：
  - 預設：https://raw.githack.com/Shiroyashatw/shanhailu/0da2e00ecd6a24ff74b175a8502b37376bdf3c9d/index.html
  - 3e：https://raw.githack.com/Shiroyashatw/shanhailu/0da2e00ecd6a24ff74b175a8502b37376bdf3c9d/index.html?art=3e
  - 測試用參數（直接進鎮）：`?seed=7&fresh=1&origin=drifter&art=3e`
- 沒有任何 repo 寫入（除了本資料夾）；沒有改設定、沒有推 PR 分支、沒有開分支。

## HEAD 檢查
| | 開工（15:07Z） | 結束前 |
|---|---|---|
| feat/v2-move-2026-12-02 | 0da2e00ecd6a24ff74b175a8502b37376bdf3c9d | 見 PR 留言（推送後再查一次） |
| main | 6b3a9a6269ae516c0076908026ccc5170fb6d9e7 | 見 PR 留言 |

## 1. 候選 CDN 與 Content-Type
### raw.githack（首選）— 採用，但有兩個限制（見下）
`curl -sI`（HEAD 請求）：每個檔都回 **HTTP/2 403、text/html**（githack 不接受 HEAD）。改用 GET（`curl -s -o /dev/null -D -`）：
| 檔 | GET 狀態 | Content-Type |
|---|---|---|
| index.html | 200 | text/html; charset=utf-8 |
| css/stage.css | 200 | text/css; charset=utf-8 |
| js/game.js | 200 | application/javascript; charset=utf-8 |
| data/stage1/town-v2-80x96.json | 200 | application/json; charset=utf-8 |
| data/stage1/atlas/resident_atlas_rgba.png | **301** → raw.githubusercontent.com（同 sha 路徑） | text/html（轉址頁）；轉址目標 200 image/png、ACAO `*` |
| data/stage1/textures/*.png（抽 5 個） | **301** → raw.githubusercontent.com | 同上 |

瀏覽器實際載入（`?seed=7&fresh=1&origin=drifter&art=3e`，scripts/abort.js）：html 200 text/html ×1、css 200 text/css ×12、js 200 application/javascript ×174、json 200 application/json ×9、png 301 ×1 → 200 image/png ×1。
（本頁沒有 `<script type="module">`；全是一般 `<script src>`，另有 `?fps=1` 時 document.write 一支。）

**限制 1：githack 中介頁。** 瀏覽器第一次開任何 githack 網址會看到 rawgit.hack 的「One more step … Open the page」頁（截圖 `0_githack_interstitial.png`），點「Open the page」後設 cookie（名稱 `__Http-phish`，值不記錄）才進遊戲。人工點開網址時也會遇到這一步。

**限制 2：PNG 跨網域 → WebGL 貼圖被擋。** githack 把 png 301 到 raw.githubusercontent.com，遊戲的 Image 是跨網域載入、畫進 canvas 後上傳 WebGL 時出錯：
`THREE.WebGLState: SecurityError: Failed to execute 'texSubImage2D' on 'WebGL2RenderingContext': Tainted canvases may not be loaded.`
`THREE.WebGLState: SecurityError: Failed to execute 'texSubImage2D' on 'WebGL2RenderingContext': The image element contains cross-origin data, and may not be loaded.`
可見影響：**鐵鋪室內的 2D 裝飾（貨品、匾、架子等貼圖）在預覽上整片沒畫**；對照同 sha 本機快照（`REF_local_snapshot_E_smith_interior.png`）有畫。art=3e 鎮上每次也有 1 則同樣錯誤（假設：resident atlas 或牆面貼圖受影響；鎮景截圖與本機有局部差異，但有路人／動畫，未逐一歸因）。這是託管方式造成，不是 0da2e00 程式在本機的行為（本機快照同腳本 0 則錯誤）。

### statically.io — 無法在此環境測
`curl -sI https://cdn.statically.io/gh/…/0da2e00…/index.html` → `HTTP/1.1 403 Forbidden (agent proxy: no rule or network setting allows this host)`：雲端工作階段的網路政策擋掉此主機，不是 statically 本身的回應。未驗。

### jsDelivr — 不能用
`index.html` → HTTP/2 200 **text/plain**; charset=utf-8（照規則不能用）。其餘：css text/css、js application/javascript、json application/json、png image/png，皆帶 ACAO `*`。

## 2. 驗證方法
- Playwright 1.63.0、headless Chromium 158.0.8127.36（預裝），viewport 1280×720，未加 noProbe（3D 正常啟用）。
- 每個情境一個新 context；先用一個 context 過 githack 中介頁，只把 githack 網域的 cookie 帶進各情境（不帶 localStorage）。
- 一律對預覽網址跑（scripts/verify.js、title.js、title3e.js）。本機快照（`git archive 0da2e00` + `python3 -m http.server`）只拿來對照，結果檔名前綴 `REF_local_snapshot_`。
- 用到的掛鉤／參數（照 tests/e2e-v2stoveC.js、e2e-v2layout80b.js）：網址 `seed=7&fresh=1&origin=drifter`、`art=3e`；`SHL_TIME._force({wx:'clear'})` 與 `SHL.state.t` 設成第 1 日 10:00；`SHL_LOCAL3D._move.teleport(c,r)`、`SHL_LOCAL3D._move.goTo([[74,86]])`；`SHL_LOCAL3D._camp.last`、`SHL_LOCAL3D._shop.state()` 讀狀態。沒有改遊戲程式。

## 3. 結果
| 項目 | 結果 | 證據 |
|---|---|---|
| 進灰窯鎮・預設網址（無參數，UI：開局→身分「平民」→隨機名→確定） | ✅ scene=town、loc=huiyao（無 3D，舊 2D 鎮圖） | `A1_title_origin.png`、`A2_title_to_town_default.png`、`A_title_flow_default.json` |
| 進灰窯鎮・預設美術＋測試參數 `?seed=7&fresh=1&origin=drifter` | ✅ town／huiyao（SHL_LOCAL3D.on()=false） | `B_town_default.png` |
| 進灰窯鎮・`?art=3e`（UI 開局流程） | ✅ town／huiyao、SHL_LOCAL3D.on()=true | `A3_title_origin_art3e.png`、`A4_title_to_town_art3e.png`、`A_title_flow_art3e.json` |
| 進灰窯鎮・`?seed=7&fresh=1&origin=drifter&art=3e` | ✅ town／huiyao、3D on、80×96 走路模組在、主角 (72,86) | `C_town_art3e.png` |
| 稅卡橫木：teleport (73,86) → goTo (74,86) | ✅ 8 秒內 scene 由 town 換成 map（世界地圖，灰窯鎮「此地」） | `D_toll_before_73_86.png`、`D_toll_after_map.png` |
| 鐵鋪室內：teleport (69,52)，點 `bld-hy_smith` 門下緣（最上層元素＝bld-hy_smith，鋪子營業中） | ✅ `_shop.state().open=true`，室內場景顯示；❗**預覽上裝飾貼圖缺失**（限制 2） | `E_smith_interior.png`、對照 `REF_local_snapshot_E_smith_interior.png` |
| 灶台：teleport (73,88)，點 `gdt-gd11:cookstove` 框 → 走到 (70,88) | ✅ `_camp.last={id:'gd11:cookstove',ok:true}`、scene=wild／loc=gd11、overlay=cook、面板「灶・營火」開；沒生火、無藥爐、無水囊 | `F_cookstove_panel.png` |
| 藥爐：teleport (71,92)，點 `gdt-gd11:medstove` 框 → 走到 (68,92) | ✅ `_camp.last={id:'gd11:medstove',ok:true}`、wild／gd11、overlay=furnace、面板「藥爐・行腳藥爐」開，藥引「水 湯・有」；沒生火、身上無藥爐、無水囊 | `F_medstove_panel.png` |

備註（不下結論）：面板開著時 `SHL_LOCAL3D._move.pcCell()` 讀到 (72,84) 而不是站位格；本機快照同樣 (72,84)，tests/e2e-v2stoveC.js 註解也寫了「這個流程裡 f06b75e 也停在 (72,84)」。本輪沒有在走到站位當下另外讀格子，所以「實際站上 (70,88)／(68,92)」只以 `_camp.last.ok`（走到互動格才觸發）為依據。

## 4. 主控台錯誤（預覽網址，全部）
- **WebGL SecurityError（見限制 2）**：C_art3e 1 則、D_toll 1、E_smith 4（3 則 Tainted canvases、1 則 cross-origin data）、F_cookstove 1、F_medstove 1、A4（UI art=3e）1。完整堆疊在 `result_githack.json`、`A_title_flow_art3e.json`。
- **requestfailed net::ERR_ABORTED（js 檔）**：每次載入 6–74 則。用 scripts/abort.js 查：被中止的 URL 每一個都另有一次 200 成功回應（14/14），遊戲照常執行。假設：中介頁 cookie 後的重複請求或預載被中止；本機快照沒有這類訊息。
- githack 中介頁自身：`static.cloudflareinsights.com/beacon.min.js`、`cdn.carbonads.com/carbon.js` ERR_TUNNEL_CONNECTION_FAILED（雲端環境網路政策擋；只出現在中介頁，不是遊戲）。
- warning：`GL Driver Message … GPU stall due to ReadPixels`（B 情境 4 則，SwiftShader 效能提示）。
- pageerror：無。HTTP 4xx/5xx：無。
- 本機快照對照（同腳本）：0 則錯誤（B 只有 4 則 GPU stall warning）。
